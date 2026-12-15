require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes, randomUUID, createHmac } = require('node:crypto');
const { MikroORM } = require('@mikro-orm/postgresql');
const { NestFactory } = require('@nestjs/core');
const { FastifyAdapter } = require('@nestjs/platform-fastify');
const cookie = require('@fastify/cookie');
const { FeatureModule } = require('../../dist/feature-module');
const { PostgresIdentityRepository } = require('../../dist/identity/infrastructure/postgres-identity-repository');
const { PostgresRateLimiter } = require('../../dist/identity/infrastructure/postgres-rate-limiter');
const { hashPassword } = require('../../dist/identity/infrastructure/password-hasher');
const { SessionService } = require('../../dist/identity/application/session-service');

const url = process.env.TEST_DATABASE_URL;
test('authenticated organization creation binds owner and default departments transactionally', { skip: !url }, async () => {
  const orm = new MikroORM({ clientUrl: url, entities: [], discovery: { warnWhenNoEntities: false } });
  await orm.connect();
  const conn = orm.em.getConnection(), userId = randomUUID(), email = `${userId}@example.com`, slug = `test-${userId}`;
  const secret = randomBytes(32), hash = await hashPassword('a sufficiently long password');
  const sessions = new SessionService(new PostgresIdentityRepository(orm), hash, 60000);
  const runtime = { orm, sessions, limiter: new PostgresRateLimiter(orm, secret), config: { webOrigin: 'http://localhost:3000', secureCookie: false } };
  const app = await NestFactory.create(FeatureModule.register(runtime), new FastifyAdapter(), { logger: false });
  let organizationId;
  try {
    await app.register(cookie); await app.init();
    const server = app.getHttpAdapter().getInstance(); await server.ready();
    await conn.execute('insert into identity_users (id,email,full_name,password_hash,email_verified_at,terms_accepted_at,privacy_accepted_at) values (?, ?, ?, ?, now(), now(), now())', [userId, email, 'Test', hash]);
    const session = await sessions.login(email, 'a sufficiently long password');
    assert.ok(session);
    const headers = { cookie: `kb_session=${session.token}`, origin: 'http://localhost:3000' };
    assert.equal((await server.inject({ method: 'POST', url: '/organizations', headers: { ...headers, origin: 'https://attacker.test' }, payload: { name: 'Test', slug } })).statusCode, 403);
    assert.equal((await server.inject({ method: 'POST', url: '/organizations', payload: { name: 'Test', slug }, headers: { origin: 'http://localhost:3000' } })).statusCode, 401);
    const response = await server.inject({ method: 'POST', url: '/organizations', headers, payload: { name: 'Test', slug } });
    assert.equal(response.statusCode, 201);
    organizationId = response.json().id;
    const members = await conn.execute('select role,status from organization_memberships where organization_id = ? and user_id = ?', [organizationId, userId]);
    assert.deepEqual(members, [{ role: 'owner', status: 'active' }]);
    const departments = await conn.execute('select id from organization_departments where organization_id = ?', [organizationId]);
    assert.equal(departments.length, 14);
    assert.equal((await server.inject({ method: 'POST', url: '/organizations', headers, payload: { name: 'Duplicate', slug } })).statusCode, 409);
    await sessions.logout(session.token);
    assert.equal((await server.inject({ method: 'POST', url: '/organizations', headers, payload: { name: 'Again', slug: `${slug}-again` } })).statusCode, 401);
  } finally {
    await app.close();
    if (organizationId) await conn.execute('delete from organizations where id = ?', [organizationId]);
    await conn.execute('delete from identity_users where id = ?', [userId]);
    const digest = createHmac('sha256', secret).update('organization-create-user').update('\0').update(userId).digest('hex');
    await conn.execute('delete from identity_rate_limits where key_digest = ?', [digest]);
    await orm.close();
  }
});
