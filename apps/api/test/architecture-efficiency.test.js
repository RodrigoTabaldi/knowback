const test = require('node:test');
const assert = require('node:assert/strict');
const { ReadinessCheck, RequestMetrics } = require('../dist/health');
const { PostgresKnowledge } = require('../dist/knowledge/infrastructure/postgres-knowledge');
const { Migration20261215000008 } = require('../dist/migrations/Migration20261215000008');
const { Migration20261217000010 } = require('../dist/migrations/Migration20261217000010');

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

test('migration 00010 creates tenant-scoped FTS GIN, desc cursor index, missing indexes, outbox lease and InitPlan RLS', async () => {
  const migration = new Migration20261217000010();
  const upSql = [];
  const downSql = [];

  migration.addSql = sql => upSql.push(sql);
  await migration.up();

  migration.addSql = sql => downSql.push(sql);
  await migration.down();

  assert.ok(upSql.some(sql => sql.includes('create extension if not exists btree_gin')));
  assert.ok(upSql.some(sql => sql.includes('search_vector tsvector generated always as')));
  assert.ok(upSql.some(sql => sql.includes('knowledge_entries_org_search_idx') && sql.includes('(organization_id, search_vector)')));
  assert.ok(upSql.some(sql => sql.includes('knowledge_entries_org_created_desc_idx') && sql.includes('(organization_id, created_at desc, id desc)')));
  assert.ok(upSql.some(sql => sql.includes('organization_memberships_user_active_idx')));
  assert.ok(upSql.some(sql => sql.includes('continuity_interviews_org_subject_idx')));
  assert.ok(upSql.some(sql => sql.includes('locked_until timestamptz')));
  assert.ok(upSql.some(sql => sql.includes("(select nullif(current_setting('app.organization_id', true), '')::uuid)")));
  assert.ok(downSql.some(sql => sql.includes('drop index if exists knowledge_entries_org_search_idx')));
  assert.ok(downSql.some(sql => sql.includes('drop column if exists locked_until')));
});

test('knowledge list avoids (? = \'\' or ...) and FOR SHARE on read queries', async () => {
  const executed = [];
  const conn = {
    async transactional(fn) { return fn({}); },
    async execute(sql) {
      executed.push(sql);
      if (sql.includes('from organization_memberships')) return [{ role: 'member' }];
      return [];
    },
  };
  const repo = new PostgresKnowledge({ em: { getConnection: () => conn } });
  const orgId = '11111111-1111-4111-8111-111111111111';
  const actorId = '22222222-2222-4222-8222-222222222222';

  await repo.list(orgId, actorId, '');
  const membershipSql = executed.find(sql => sql.includes('from organization_memberships'));
  const listSql = executed.find(sql => sql.includes('from knowledge_entries'));
  assert.ok(membershipSql && !membershipSql.includes('for share'));
  assert.ok(listSql && !listSql.includes('search_vector') && !listSql.includes("? = ''"));

  executed.length = 0;
  await repo.list(orgId, actorId, 'impressora');
  const searchSql = executed.find(sql => sql.includes('from knowledge_entries'));
  assert.ok(searchSql && searchSql.includes('k.search_vector @@ plainto_tsquery') && !searchSql.includes("? = ''"));
});

test('request metrics optionally exposes dbPool and dbReadPool snapshots', () => {
  const metrics = new RequestMetrics(
    16,
    () => ({ total: 2, idle: 1, waiting: 0, max: 10 }),
    () => ({ total: 4, idle: 3, waiting: 0, max: 15 }),
  );
  metrics.record(12.5, 200);
  const snap = metrics.snapshot();
  assert.deepEqual(snap.dbPool, { total: 2, idle: 1, waiting: 0, max: 10 });
  assert.deepEqual(snap.dbReadPool, { total: 4, idle: 3, waiting: 0, max: 15 });
});

test('knowledge list verifies membership on primary and runs heavy query on read replica', async () => {
  const primaryQueries = [];
  const replicaQueries = [];
  const primaryConn = {
    async transactional(fn) { return fn({}); },
    async execute(sql) {
      primaryQueries.push(sql);
      if (sql.includes('from organization_memberships')) return [{ role: 'member' }];
      return [];
    },
  };
  const replicaConn = {
    async transactional(fn) { return fn({}); },
    async execute(sql) {
      replicaQueries.push(sql);
      return [];
    },
  };
  const repo = new PostgresKnowledge(
    { em: { getConnection: () => primaryConn } },
    { em: { getConnection: () => replicaConn } },
  );
  const orgId = '11111111-1111-4111-8111-111111111111';
  const actorId = '22222222-2222-4222-8222-222222222222';

  await repo.list(orgId, actorId, 'impressora');
  assert.ok(primaryQueries.some(sql => sql.includes('from organization_memberships')));
  assert.ok(!primaryQueries.some(sql => sql.includes('from knowledge_entries')));
  assert.ok(replicaQueries.some(sql => sql.includes("set_config('app.organization_id'")));
  assert.ok(replicaQueries.some(sql => sql.includes('from knowledge_entries')));
});
