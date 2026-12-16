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
test('HTTP paths enforce membership, role, interview privacy, origin and revocation', { skip: !url }, async () => {
  const orm = new MikroORM({ clientUrl: url, entities: [], discovery: { warnWhenNoEntities: false } });
  await orm.connect();
  const conn = orm.em.getConnection();
  const org = randomUUID(), otherOrg = randomUUID(), department = randomUUID();
  const owner = randomUUID(), member = randomUUID(), other = randomUUID();
  const sessions = { owner, member, other };
  const runtime = { orm, config: { webOrigin: 'http://localhost:3000', secureCookie: false }, limiter: { async allow() { return true; } }, sessions: { async authenticate(token) { return sessions[token] ? { userId: sessions[token] } : null; } } };
  const app = await NestFactory.create(FeatureModule.register(runtime), new FastifyAdapter(), { logger: false });
  try {
    await app.register(cookie);
    await app.init();
    const server = app.getHttpAdapter().getInstance();
    await server.ready();
    await conn.execute('insert into organizations (id,name,slug) values (?, ?, ?), (?, ?, ?)', [org, 'A', org, otherOrg, 'B', otherOrg]);
    for (const id of [owner, member, other]) await conn.execute('insert into identity_users (id,email,full_name,terms_accepted_at,privacy_accepted_at) values (?, ?, ?, now(), now())', [id, `${id}@example.com`, 'Test']);
    for (const [tenant, user, role] of [[org, owner, 'owner'], [org, member, 'member'], [otherOrg, other, 'owner']]) {
      await conn.execute("insert into organization_memberships (organization_id,user_id,role,status) values (?, ?, ?, 'active')", [tenant, user, role]);
    }
    await conn.execute('insert into organization_departments (organization_id,id,name) values (?, ?, ?)', [org, department, 'Test']);
    const inject = (method, path, who, payload, origin = 'http://localhost:3000') => server.inject({ method, url: `/organizations/${org}/${path}`, headers: { cookie: `kb_session=${who}`, origin }, payload });
    assert.equal((await inject('GET', 'learning-paths', 'missing')).statusCode, 401);
    assert.equal((await inject('POST', 'learning-paths', 'owner', { title: 'Path', departmentId: department }, 'https://attacker.test')).statusCode, 403);
    assert.equal((await inject('POST', 'learning-paths', 'member', { title: 'Path', departmentId: department })).statusCode, 403);
    assert.equal((await inject('GET', 'learning-paths', 'other')).statusCode, 403);
    assert.equal((await inject('POST', 'learning-paths', 'owner', { title: 'Path', departmentId: randomUUID() })).statusCode, 400);
    assert.equal((await inject('POST', 'learning-paths', 'owner', { title: 'Path', jobTitleId: randomUUID() })).statusCode, 400);
    assert.equal((await inject('POST', 'learning-paths', 'owner', { title: 'Path', departmentId: department })).statusCode, 201);
    assert.equal((await inject('GET', 'learning-paths', 'owner')).json().length, 1);
    const interview = await inject('POST', 'continuity-interviews', 'member', { subjectUserId: member, reason: 'vacation' });
    assert.equal(interview.statusCode, 201);
    const interviewId = interview.json().id;
    const answers = `continuity-interviews/${interviewId}/answers`;
    const status = `continuity-interviews/${interviewId}/status`;
    assert.equal((await inject('POST', answers, 'member', { question: 'Q', answer: 'A' })).statusCode, 400);
    assert.equal((await inject('GET', answers, 'owner')).statusCode, 403);
    assert.equal((await inject('POST', status, 'member', { status: 'completed' })).statusCode, 400);
    assert.equal((await inject('POST', status, 'member', { status: 'in_progress' }, 'https://attacker.test')).statusCode, 403);
    assert.equal((await inject('POST', status, 'member', { status: 'in_progress' })).statusCode, 201);
    assert.equal((await inject('POST', answers, 'member', { question: ' Q ', answer: ' A ' })).statusCode, 201);
    assert.equal((await inject('GET', answers, 'member')).json()[0].answer, 'A');
    assert.equal((await inject('POST', status, 'member', { status: 'completed' })).statusCode, 201);
    assert.equal((await inject('POST', answers, 'member', { question: 'Q', answer: 'A' })).statusCode, 400);
    const shared = (await inject('POST', 'continuity-interviews', 'owner', { subjectUserId: member, reason: 'replacement' })).json().id;
    const sharedStatus = `continuity-interviews/${shared}/status`, sharedAnswers = `continuity-interviews/${shared}/answers`;
    assert.equal((await inject('POST', sharedStatus, 'owner', { status: 'in_progress' })).statusCode, 403);
    assert.equal((await inject('POST', sharedStatus, 'member', { status: 'in_progress' })).statusCode, 201);
    assert.equal((await inject('POST', sharedAnswers, 'owner', { question: 'Q', answer: 'A' })).statusCode, 403);
    assert.equal((await inject('POST', sharedAnswers, 'member', { question: 'Q', answer: 'A' })).statusCode, 201);
    assert.equal((await inject('GET', sharedAnswers, 'owner')).json()[0].answer, 'A');
    assert.equal((await inject('GET', sharedAnswers, 'other')).statusCode, 403);
    assert.equal((await inject('POST', 'continuity-interviews', 'member', { subjectUserId: owner, reason: 'vacation' })).statusCode, 403);
    assert.equal((await inject('GET', 'continuity-interviews', 'owner')).json().length, 1);
    assert.equal((await inject('GET', 'continuity-interviews', 'member')).json().length, 2);
    assert.equal((await inject('GET', 'continuity-interviews', 'owner')).json()[0].can_edit, false);
    assert.equal((await inject('GET', 'continuity-interviews', 'member')).json().every(item => item.can_edit), true);
    await conn.execute("update organization_memberships set status = 'suspended' where organization_id = ? and user_id = ?", [org, member]);
    assert.equal((await inject('GET', 'continuity-interviews', 'member')).statusCode, 403);
    assert.equal((await inject('GET', sharedAnswers, 'member')).statusCode, 403);
  } finally {
    await app.close();
    await conn.execute('delete from learning_paths where organization_id = ?', [org]);
    await conn.execute('delete from continuity_interviews where organization_id = ?', [org]);
    await conn.execute('delete from organizations where id in (?, ?)', [org, otherOrg]);
    await conn.execute('delete from identity_users where id in (?, ?, ?)', [owner, member, other]);
    await orm.close();
  }
});
