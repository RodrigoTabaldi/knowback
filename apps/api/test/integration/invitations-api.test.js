require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { MikroORM } = require('@mikro-orm/postgresql');
const { NestFactory } = require('@nestjs/core');
const { FastifyAdapter } = require('@nestjs/platform-fastify');
const cookie = require('@fastify/cookie');
const { FeatureModule } = require('../../dist/feature-module');

const url = process.env.TEST_DATABASE_URL;
test('invitations require an administrator and can be consumed only once by a verified user', { skip: !url }, async () => {
  const orm = await MikroORM.init({ clientUrl: url, entities: [], discovery: { warnWhenNoEntities: false } });
  const conn = orm.em.getConnection(), org = randomUUID(), owner = randomUUID(), member = randomUUID(), other = randomUUID();
  const sessions = { owner, member, other };
  const runtime = { orm, config: { webOrigin: 'http://localhost:3000', secureCookie: false }, limiter: { async allow() { return true; } }, sessions: { async authenticate(token) { return sessions[token] ? { userId: sessions[token] } : null; } } };
  const app = await NestFactory.create(FeatureModule.register(runtime), new FastifyAdapter(), { logger: false });
  try {
    await app.register(cookie); await app.init();
    const server = app.getHttpAdapter().getInstance(); await server.ready();
    await conn.execute('insert into organizations (id,name,slug) values (?, ?, ?)', [org, 'Test', org]);
    for (const user of [owner, member, other]) await conn.execute('insert into identity_users (id,email,full_name,email_verified_at,terms_accepted_at,privacy_accepted_at) values (?, ?, ?, now(), now(), now())', [user, `${user}@example.com`, 'Test']);
    await conn.execute("insert into organization_memberships (organization_id,user_id,role,status) values (?, ?, 'owner', 'active')", [org, owner]);
    const post = (path, who, payload, origin = 'http://localhost:3000') => server.inject({ method: 'POST', url: path, headers: { cookie: `kb_session=${who}`, origin }, payload });
    assert.equal((await post(`/organizations/${org}/invitations`, 'member')).statusCode, 403);
    assert.equal((await post(`/organizations/${org}/invitations`, 'owner', undefined, 'https://attacker.test')).statusCode, 403);
    const invite = await post(`/organizations/${org}/invitations`, 'owner');
    assert.equal(invite.statusCode, 201);
    const token = invite.json().token;
    assert.match(token, /^[A-Za-z0-9_-]{43}$/);
    const results = await Promise.all([post('/organizations/invitations/accept', 'member', { token }), post('/organizations/invitations/accept', 'other', { token })]);
    assert.deepEqual(results.map(result => result.statusCode).sort(), [201, 400]);
    assert.equal((await post('/organizations/invitations/accept', 'member', { token })).statusCode, 400);
    const joined = await conn.execute("select role from organization_memberships where organization_id = ? and role = 'member'", [org]);
    assert.deepEqual(joined, [{ role: 'member' }]);
    const stored = await conn.execute('select token_digest from organization_invitations where organization_id = ?', [org]);
    assert.notEqual(stored[0].token_digest, token);
    const token2 = (await post(`/organizations/${org}/invitations`, 'owner')).json().token;
    const remaining = results[0].statusCode === 400 ? 'member' : 'other';
    const remainingId = sessions[remaining];
    await conn.execute('update identity_users set email_verified_at = null where id = ?', [remainingId]);
    assert.equal((await post('/organizations/invitations/accept', remaining, { token: token2 })).statusCode, 400);
    await conn.execute('update identity_users set email_verified_at = now() where id = ?', [remainingId]);
    await conn.execute('update organization_invitations set expires_at = now() - interval \'1 second\' where token_digest = ?', [require('node:crypto').createHash('sha256').update(token2).digest('hex')]);
    assert.equal((await post('/organizations/invitations/accept', remaining, { token: token2 })).statusCode, 400);
  } finally {
    await app.close();
    await conn.execute('delete from organization_invitations where organization_id = ?', [org]);
    await conn.execute('delete from organizations where id = ?', [org]);
    await conn.execute('delete from identity_users where id in (?, ?, ?)', [owner, member, other]);
    await orm.close();
  }
});

test('invitation lookup without tenant exposes only the matching digest to a non-bypass role', { skip: !url }, async () => {
  const orm = await MikroORM.init({ clientUrl: url, entities: [], discovery: { warnWhenNoEntities: false } });
  const conn = orm.em.getConnection(), org = randomUUID(), owner = randomUUID(), digest = 'a'.repeat(64), otherDigest = 'b'.repeat(64), role = `kb_inv_${randomUUID().replaceAll('-', '')}`, rollback = new Error('rollback');
  try {
    await assert.rejects(() => conn.transactional(async tx => {
      const exec = (sql, params = []) => conn.execute(sql, params, 'all', tx);
      await exec(`create role ${role} nologin`);
      await exec(`grant usage on schema public to ${role}`);
      await exec(`grant select, update on organization_invitations to ${role}`);
      await exec('insert into organizations (id,name,slug) values (?, ?, ?)', [org, 'Test', org]);
      await exec('insert into identity_users (id,email,full_name,terms_accepted_at,privacy_accepted_at) values (?, ?, ?, now(), now())', [owner, `${owner}@example.com`, 'Test']);
      await exec("insert into organization_memberships (organization_id,user_id,role,status) values (?, ?, 'owner', 'active')", [org, owner]);
      await exec("insert into organization_invitations (organization_id,id,token_digest,created_by,expires_at) values (?, ?, ?, ?, now() + interval '1 hour'), (?, ?, ?, ?, now() + interval '1 hour')", [org, randomUUID(), digest, owner, org, randomUUID(), otherDigest, owner]);
      await exec(`set local role ${role}`);
      assert.equal((await exec('select id from organization_invitations')).length, 0);
      await exec("select set_config('app.invitation_digest', ?, true)", [digest]);
      assert.equal((await exec('select id from organization_invitations')).length, 1);
      assert.equal((await exec('update organization_invitations set consumed_at = now() returning id')).length, 0);
      throw rollback;
    }), error => error === rollback);
  } finally { await orm.close(); }
});
