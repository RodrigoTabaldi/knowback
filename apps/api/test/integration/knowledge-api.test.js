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

test('knowledge is private before review, published only after approval, searchable and tenant isolated', { skip: !url }, async () => {
  const orm = await MikroORM.init({ clientUrl: url, entities: [], discovery: { warnWhenNoEntities: false } });
  const conn = orm.em.getConnection(), org = randomUUID(), otherOrg = randomUUID(), author = randomUUID(), reviewer = randomUUID(), member = randomUUID(), viewer = randomUUID(), outsider = randomUUID();
  const sessions = { author, reviewer, member, viewer, outsider };
  const runtime = { orm, config: { webOrigin: 'http://localhost:3000', secureCookie: false }, limiter: { async allow() { return true; } }, sessions: { async authenticate(token) { return sessions[token] ? { userId: sessions[token] } : null; } } };
  const app = await NestFactory.create(FeatureModule.register(runtime), new FastifyAdapter(), { logger: false });
  try {
    await app.register(cookie); await app.init(); const server = app.getHttpAdapter().getInstance(); await server.ready();
    await conn.execute('insert into organizations (id,name,slug) values (?, ?, ?), (?, ?, ?)', [org, 'A', org, otherOrg, 'B', otherOrg]);
    for (const id of [author, reviewer, member, viewer, outsider]) await conn.execute('insert into identity_users (id,email,full_name,terms_accepted_at,privacy_accepted_at) values (?, ?, ?, now(), now())', [id, `${id}@example.com`, 'Test']);
    for (const [tenant, user, role] of [[org, author, 'member'], [org, reviewer, 'reviewer'], [org, member, 'member'], [org, viewer, 'viewer'], [otherOrg, outsider, 'owner']]) await conn.execute("insert into organization_memberships (organization_id,user_id,role,status) values (?, ?, ?, 'active')", [tenant, user, role]);
    const call = (method, path, who, payload, origin = 'http://localhost:3000') => server.inject({ method, url: `/organizations/${org}/knowledge${path}`, headers: { cookie: `kb_session=${who}`, origin }, payload });
    assert.equal((await call('POST', '', 'author', { title: 'Impressora', body: 'Reinicie a impressora' }, 'https://attacker.test')).statusCode, 403);
    assert.equal((await call('POST', '', 'viewer', { title: 'Impressora', body: 'Reinicie a impressora' })).statusCode, 403);
    const created = await call('POST', '', 'author', { title: 'Impressora', body: 'Reinicie a impressora' });
    assert.equal(created.statusCode, 201); const id = created.json().id;
    assert.equal((await call('GET', '', 'member')).json().length, 0);
    assert.equal((await call('GET', '', 'reviewer')).json().length, 0);
    assert.equal((await call('GET', '', 'outsider')).statusCode, 403);
    assert.equal((await call('POST', `/${id}/status`, 'author', { status: 'published' })).statusCode, 403);
    assert.equal((await call('POST', `/${id}/status`, 'author', { status: 'pending_review' })).statusCode, 201);
    assert.equal((await call('GET', '', 'reviewer')).json().length, 1);
    assert.equal((await call('POST', `/${id}/status`, 'member', { status: 'approved' })).statusCode, 403);
    assert.equal((await call('POST', `/${id}/status`, 'reviewer', { status: 'published' })).statusCode, 400);
    assert.equal((await call('POST', `/${id}/status`, 'reviewer', { status: 'approved' })).statusCode, 201);
    assert.equal((await call('POST', `/${id}/status`, 'reviewer', { status: 'published' })).statusCode, 201);
    assert.equal((await call('GET', '?q=impressora', 'member')).json()[0].id, id);
    assert.equal((await call('GET', '?q=irrelevante', 'member')).json().length, 0);
    await conn.execute("insert into knowledge_entries (organization_id,id,author_id,title,body,status) select ?, gen_random_uuid(), ?, 'Impressora ' || n, 'Procedimento', 'published' from generate_series(1,50) n", [org, author]);
    const firstPage = (await call('GET', '?q=impressora&page=0', 'member')).json();
    const secondPage = (await call('GET', '?q=impressora&page=1', 'member')).json();
    assert.equal(firstPage.length, 50); assert.equal(secondPage.length, 1);
    assert.equal(new Set([...firstPage, ...secondPage].map(entry => entry.id)).size, 51);
    assert.equal((await call('GET', '?page=-1', 'member')).statusCode, 400);
    assert.equal((await call('GET', '?page=10001', 'member')).statusCode, 400);
    assert.equal((await call('GET', '?page=1', 'outsider')).statusCode, 403);
    await conn.execute("update organization_memberships set status = 'suspended' where organization_id = ? and user_id = ?", [org, member]);
    assert.equal((await call('GET', '', 'member')).statusCode, 403);
    assert.equal((await call('POST', '', 'member', { title: 'Teste', body: 'Resolução' })).statusCode, 403);
  } finally {
    await app.close(); await conn.execute('delete from knowledge_entries where organization_id = ?', [org]);
    await conn.execute('delete from organizations where id in (?, ?)', [org, otherOrg]);
    await conn.execute('delete from identity_users where id in (?, ?, ?, ?, ?)', [author, reviewer, member, viewer, outsider]); await orm.close();
  }
});

test('knowledge table denies other tenants with a non-bypass RLS role', { skip: !url }, async () => {
  const orm = await MikroORM.init({ clientUrl: url, entities: [], discovery: { warnWhenNoEntities: false } });
  const conn = orm.em.getConnection(), a = randomUUID(), b = randomUUID(), user = randomUUID(), role = `kb_knowledge_${randomUUID().replaceAll('-', '')}`, rollback = new Error('rollback');
  try {
    await assert.rejects(() => conn.transactional(async tx => {
      const exec = (sql, params = []) => conn.execute(sql, params, 'all', tx);
      await exec(`create role ${role} nologin`); await exec(`grant usage on schema public to ${role}`); await exec(`grant select on knowledge_entries to ${role}`);
      await exec('insert into organizations (id,name,slug) values (?, ?, ?), (?, ?, ?)', [a, 'A', a, b, 'B', b]);
      await exec('insert into identity_users (id,email,full_name,terms_accepted_at,privacy_accepted_at) values (?, ?, ?, now(), now())', [user, `${user}@example.com`, 'Test']);
      await exec("insert into organization_memberships (organization_id,user_id,role,status) values (?, ?, 'owner', 'active'), (?, ?, 'owner', 'active')", [a, user, b, user]);
      await exec("insert into knowledge_entries (organization_id,id,author_id,title,body,status) values (?, ?, ?, 'A', 'A', 'published'), (?, ?, ?, 'B', 'B', 'published')", [a, randomUUID(), user, b, randomUUID(), user]);
      await exec(`set local role ${role}`);
      assert.equal((await exec('select id from knowledge_entries')).length, 0);
      await exec("select set_config('app.organization_id', ?, true)", [a]);
      assert.deepEqual((await exec('select organization_id from knowledge_entries')).map(row => row.organization_id), [a]);
      throw rollback;
    }), error => error === rollback);
  } finally { await orm.close(); }
});
