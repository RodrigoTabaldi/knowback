const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withTenantTransaction } = require('../dist/organizations/infrastructure/tenant-transaction');

test('tenant context is local to the transaction and set before the operation', async () => {
  const calls = [];
  const tx = {};
  const connection = { transactional: async fn => fn(tx), execute: async (...args) => { calls.push(args); } };
  const orm = { em: { getConnection: () => connection } };
  const id = '251c71f0-e232-4c4b-b42d-238905a43231';
  const result = await withTenantTransaction(orm, id, async observed => { assert.equal(observed, tx); assert.equal(calls.length, 1); return 7; });
  assert.equal(result, 7);
  assert.deepEqual(calls[0].slice(1), [[id], 'all', tx]);
  assert.match(calls[0][0], /set_config\('app\.organization_id', \?, true\)/);
  await assert.rejects(() => withTenantTransaction(orm, 'invalid', async () => {}));
});
