const test = require('node:test');
const assert = require('node:assert/strict');
const { ReadinessCheck } = require('../dist/health');
const { PostgresKnowledge } = require('../dist/knowledge/infrastructure/postgres-knowledge');
const { Migration20261215000008 } = require('../dist/migrations/Migration20261215000008');

test('readiness check coalesces concurrent probes into a single database call', async () => {
  let probeCalls = 0;
  const check = new ReadinessCheck(async () => {
    probeCalls += 1;
    await new Promise(resolve => setTimeout(resolve, 25));
  }, 500);

  const results = await Promise.all(Array.from({ length: 20 }, () => check.ready()));
  assert.equal(probeCalls, 1);
  assert.ok(results.every(value => value === true));
});

test('knowledge pagination rejects out-of-range pages before querying the database', async () => {
  let queried = false;
  const fakeOrm = {
    em: {
      getConnection() {
        queried = true;
        return {};
      },
    },
  };
  const repo = new PostgresKnowledge(fakeOrm);
  const orgId = '11111111-1111-4111-8111-111111111111';
  const actorId = '22222222-2222-4222-8222-222222222222';

  await assert.rejects(() => repo.list(orgId, actorId, '', -1), /Invalid request/);
  await assert.rejects(() => repo.list(orgId, actorId, '', 10001), /Invalid request/);
  assert.equal(queried, false);
});

test('migration 00008 creates and drops composite tenant pagination indexes', async () => {
  const migration = new Migration20261215000008();
  const upSql = [];
  const downSql = [];

  migration.addSql = sql => upSql.push(sql);
  await migration.up();

  migration.addSql = sql => downSql.push(sql);
  await migration.down();

  assert.ok(upSql.some(sql => sql.includes('knowledge_entries_org_created_idx')));
  assert.ok(upSql.some(sql => sql.includes('learning_paths_org_created_idx')));
  assert.ok(upSql.some(sql => sql.includes('continuity_interviews_org_created_idx')));
  assert.equal(downSql.length, 3);
});
