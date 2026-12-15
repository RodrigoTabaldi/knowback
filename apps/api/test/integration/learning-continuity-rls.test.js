const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { MikroORM } = require('@mikro-orm/postgresql');

const url = process.env.TEST_DATABASE_URL;
test('learning and continuity tables apply tenant RLS and reset transaction context', { skip: !url }, async () => {
  const orm = await MikroORM.init({ clientUrl: url, entities: [], discovery: { warnWhenNoEntities: false } });
  const conn = orm.em.getConnection();
  const orgA = randomUUID(), orgB = randomUUID(), userA = randomUUID(), userB = randomUUID();
  const departmentA = randomUUID(), departmentB = randomUUID();
  const rollback = new Error('rollback fixtures');
  const role = `kb_test_${randomUUID().replaceAll('-', '')}`;
  try {
    await assert.rejects(() => conn.transactional(async tx => {
      const exec = (sql, params = []) => conn.execute(sql, params, 'all', tx);
      await exec(`create role ${role} nologin`);
      await exec(`grant usage on schema public to ${role}`);
      await exec(`grant select on learning_paths, continuity_interviews to ${role}`);
      await exec('insert into organizations (id,name,slug) values (?, ?, ?), (?, ?, ?)', [orgA, 'A', orgA, orgB, 'B', orgB]);
      await exec('insert into identity_users (id,email,full_name,terms_accepted_at,privacy_accepted_at) values (?, ?, ?, now(), now()), (?, ?, ?, now(), now())', [userA, `${userA}@example.com`, 'A', userB, `${userB}@example.com`, 'B']);
      await exec("insert into organization_memberships (organization_id,user_id,role,status) values (?, ?, 'owner', 'active'), (?, ?, 'owner', 'active')", [orgA, userA, orgB, userB]);
      await exec('insert into organization_departments (organization_id,id,name) values (?, ?, ?), (?, ?, ?)', [orgA, departmentA, 'A', orgB, departmentB, 'B']);
      await exec("insert into learning_paths (organization_id,id,title,department_id,status,created_by) values (?, ?, 'A', ?, 'draft', ?), (?, ?, 'B', ?, 'draft', ?)", [orgA, randomUUID(), departmentA, userA, orgB, randomUUID(), departmentB, userB]);
      await exec("insert into continuity_interviews (organization_id,id,subject_user_id,created_by,reason,status) values (?, ?, ?, ?, 'vacation', 'draft'), (?, ?, ?, ?, 'vacation', 'draft')", [orgA, randomUUID(), userA, userA, orgB, randomUUID(), userB, userB]);
      await exec(`set local role ${role}`);
      assert.equal((await exec('select * from learning_paths')).length, 0);
      await exec("select set_config('app.organization_id', ?, true)", [orgA]);
      for (const table of ['learning_paths', 'continuity_interviews']) {
        const rows = await exec(`select organization_id from ${table}`);
        assert.deepEqual(rows.map(row => row.organization_id), [orgA]);
      }
      await exec("select set_config('app.organization_id', ?, true)", [orgB]);
      assert.equal((await exec('select organization_id from learning_paths'))[0].organization_id, orgB);
      throw rollback;
    }), error => error === rollback);
  } finally { await orm.close(); }
});
