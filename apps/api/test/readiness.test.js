const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ReadinessCheck } = require('../dist/health');

test('readiness fails closed when unconfigured or when the dependency fails', async () => {
  assert.equal(await new ReadinessCheck(null).ready(), false);
  assert.equal(await new ReadinessCheck(async () => { throw new Error('offline'); }).ready(), false);
  assert.equal(await new ReadinessCheck(async () => {}).ready(), true);
});

test('stalled probes time out without spawning new database operations', async () => {
  let calls = 0, release;
  const check = new ReadinessCheck(() => { calls++; return new Promise(resolve => { release = resolve; }); }, 10);
  assert.deepEqual(await Promise.all([check.ready(), check.ready()]), [false, false]);
  assert.equal(await check.ready(), false);
  assert.equal(calls, 1);
  release();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(await check.ready(), false);
  assert.equal(calls, 2);
});
