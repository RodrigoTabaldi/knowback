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
