const test = require('node:test');
const assert = require('node:assert/strict');
const { PasswordResetService } = require('../dist/identity/application/password-reset-service');
const { RequestMetrics } = require('../dist/health');
const { PostgresKnowledge } = require('../dist/knowledge/infrastructure/postgres-knowledge');
const { Migration20261215000009 } = require('../dist/migrations/Migration20261215000009');
const { digestOpaqueToken, createOpaqueToken } = require('../dist/identity/domain/opaque-token');

test('password reset service normalizes email, validates policy, and passes token digest', async () => {
  let requestedEmail = '';
  let consumedDigest = '';
  let consumedHash = '';
  const service = new PasswordResetService({
    async createResetChallenge(input) {
      requestedEmail = input.email;
      return true;
    },
    async consumeResetAndSetPassword(digest, hash) {
      consumedDigest = digest;
      consumedHash = hash;
      return true;
    },
  });

  await service.requestReset('  User@Example.COM ');
  assert.equal(requestedEmail, 'user@example.com');

  const token = createOpaqueToken();
  await assert.rejects(() => service.confirmReset('bad-token', 'StrongPass1234!', 'StrongPass1234!'), /Invalid password reset/);
  await assert.rejects(() => service.confirmReset(token, 'short', 'short'), /Invalid password reset/);
  await assert.rejects(() => service.confirmReset(token, 'StrongPass1234!', 'MismatchPass1234!'), /Invalid password reset/);

  const ok = await service.confirmReset(token, 'StrongPass1234!', 'StrongPass1234!');
  assert.equal(ok, true);
  assert.equal(consumedDigest, digestOpaqueToken(token));
  assert.ok(consumedHash.startsWith('$argon2id$'));
});

test('request metrics tracks totals, 5xx errors, and percentiles', () => {
  const metrics = new RequestMetrics(10);
  for (const ms of [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]) {
    metrics.record(ms, ms === 100 ? 500 : 200);
  }
  const snap = metrics.snapshot();
  assert.equal(snap.requestsTotal, 10);
  assert.equal(snap.errors5xx, 1);
  assert.equal(snap.sampleCount, 10);
  assert.equal(snap.p50Ms, 50);
  assert.equal(snap.p95Ms, 90);
  assert.equal(snap.p99Ms, 90);
});

test('knowledge list rejects malformed keyset cursor before querying the database', async () => {
  let queried = false;
  const repo = new PostgresKnowledge({
    em: {
      getConnection() {
        queried = true;
        return {};
      },
    },
  });
  await assert.rejects(
    () => repo.list('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', '', 0, 'invalid-cursor'),
    /Invalid request/,
  );
  assert.equal(queried, false);
});

test('migration 00009 adds reset_password outbox kind, member departments RLS, and knowledge visibility/version columns', async () => {
  const migration = new Migration20261215000009();
  const upSql = [];
  const downSql = [];
  migration.addSql = sql => upSql.push(sql);
  await migration.up();
  migration.addSql = sql => downSql.push(sql);
  await migration.down();

  assert.ok(upSql.some(s => s.includes("reset_password")));
  assert.ok(upSql.some(s => s.includes("organization_member_departments")));
  assert.ok(upSql.some(s => s.includes("force row level security")));
  assert.ok(upSql.some(s => s.includes("add column if not exists visibility")));
  assert.ok(upSql.some(s => s.includes("add column if not exists version")));
  assert.ok(downSql.length >= 5);
});
