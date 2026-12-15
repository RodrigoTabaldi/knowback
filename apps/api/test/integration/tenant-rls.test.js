const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { MikroORM } = require('@mikro-orm/postgresql');

const url = process.env.TEST_DATABASE_URL;
test('RLS isolates tenants and transaction context resets', { skip: !url }, async () => {
  const orm = await MikroORM.init({ clientUrl: url, entities: [], discovery: { warnWhenNoEntities: false } });
  const conn = orm.em.getConnection();
  const first = randomUUID(), second = randomUUID();
  const rollback = new Error('rollback test fixtures');
  try {
    await assert.rejects(() => conn.transactional(async tx => {
      const exec = (sql, params = []) => conn.execute(sql, params, 'all', tx);
      await exec('create role knowback_rls_test nologin');
      await exec('grant usage on schema public to knowback_rls_test');
      await exec('grant select, insert, update, delete on organization_departments to knowback_rls_test');
      await exec('insert into organizations (id,name,slug) values (?, ?, ?), (?, ?, ?)', [first, 'A', first, second, 'B', second]);
      await exec('insert into organization_departments (organization_id,id,name) values (?, ?, ?), (?, ?, ?)', [first, randomUUID(), 'A', second, randomUUID(), 'B']);
      await exec('set local role knowback_rls_test');
      let rows = await exec('select * from organization_departments');
      assert.equal(rows.length, 0);
      await exec("select set_config('app.organization_id', ?, true)", [first]);
      rows = await exec('select * from organization_departments');
      assert.equal(rows.length, 1);
      assert.equal(rows[0].organization_id, first);
      await exec("select set_config('app.organization_id', ?, true)", [second]);
      rows = await exec('select * from organization_departments');
      assert.equal(rows.length, 1);
      assert.equal(rows[0].organization_id, second);
      throw rollback;
    }), error => error === rollback);
  } finally { await orm.close(); }
});

test('membership discovery exposes only the current user’s active memberships and grants no writes', { skip: !url }, async () => {
  const orm = await MikroORM.init({ clientUrl: url, entities: [], discovery: { warnWhenNoEntities: false } });
  const conn = orm.em.getConnection(), orgA = randomUUID(), orgB = randomUUID(), orgC = randomUUID(), user = randomUUID(), other = randomUUID();
  const rollback = new Error('rollback fixtures'), role = `kb_discovery_${randomUUID().replaceAll('-', '')}`;
  try {
    await assert.rejects(() => conn.transactional(async tx => {
      const exec = (sql, params = []) => conn.execute(sql, params, 'all', tx);
      await exec(`create role ${role} nologin`);
      await exec(`grant usage on schema public to ${role}`);
      await exec(`grant select, update on organization_memberships to ${role}`);
      await exec('insert into organizations (id,name,slug) values (?, ?, ?), (?, ?, ?), (?, ?, ?)', [orgA, 'A', orgA, orgB, 'B', orgB, orgC, 'C', orgC]);
      await exec('insert into identity_users (id,email,full_name,terms_accepted_at,privacy_accepted_at) values (?, ?, ?, now(), now()), (?, ?, ?, now(), now())', [user, `${user}@example.com`, 'User', other, `${other}@example.com`, 'Other']);
      await exec("insert into organization_memberships (organization_id,user_id,role,status) values (?, ?, 'member', 'active'), (?, ?, 'member', 'suspended'), (?, ?, 'owner', 'active')", [orgA, user, orgB, user, orgC, other]);
      await exec(`set local role ${role}`);
      assert.equal((await exec('select * from organization_memberships')).length, 0);
      await exec("select set_config('app.user_id', ?, true)", [user]);
      assert.deepEqual((await exec('select organization_id from organization_memberships')).map(row => row.organization_id), [orgA]);
      assert.equal((await exec("update organization_memberships set role = 'owner' returning user_id")).length, 0);
      throw rollback;
    }), error => error === rollback);
  } finally { await orm.close(); }
});
