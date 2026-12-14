const { test } = require('node:test');
const assert = require('node:assert/strict');
const { PostgresOrganizationCreator } = require('../dist/organizations/infrastructure/postgres-organization-creator');

test('organization creation binds owner and departments to one transaction', async () => {
  const calls = [], tx = {};
  const connection = { transactional: async fn => fn(tx), execute: async (...args) => { calls.push(args); } };
  const creator = new PostgresOrganizationCreator({ em: { getConnection: () => connection } });
  const id = await creator.create('251c71f0-e232-4c4b-b42d-238905a43231', ' Company ', 'company');
  assert.equal(calls.length, 17);
  assert.ok(calls.every(call => call[3] === tx));
  assert.equal(calls[1][1][0], id);
  assert.match(calls[2][0], /'owner'/);
  await assert.rejects(() => creator.create('invalid', 'Company', 'company'));
  await assert.rejects(() => creator.create('251c71f0-e232-4c4b-b42d-238905a43231', 'Company', '../other'));
});
