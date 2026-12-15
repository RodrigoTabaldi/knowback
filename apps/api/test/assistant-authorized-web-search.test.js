const { test } = require('node:test');
const assert = require('node:assert/strict');
const { AuthorizedWebSearch } = require('../dist/assistant/application/authorized-web-search');

const membership = { userId: 'u', organizationId: 'o', role: 'member', status: 'active', managedDepartmentIds: [] };
const permitted = { membership, companyAllows: true, userAllowed: true, providerAuthorized: true };

test('search uses only a reviewed public query, after authorization and quota reservation', async () => {
  const calls = [];
  const service = new AuthorizedWebSearch({ async authorization() { calls.push('authorization'); return permitted; },
    async approvedPublicQuery(org, id) { calls.push('query'); assert.equal(org, 'o'); assert.equal(id, 'approved-id'); return 'official product documentation'; } },
  { async reserve() { calls.push('quota'); return true; } },
  { async search(query) { calls.push('provider'); assert.equal(query, 'official product documentation'); return [{ title: 'Docs', url: 'https://example.com', description: '' }]; } },
  () => new Date('2026-01-01T00:00:00Z'));
  const result = await service.search('o', 'u', 'approved-id');
  assert.deepEqual(calls, ['authorization', 'query', 'quota', 'provider']);
  assert.equal(result[0].accessedAt, '2026-01-01T00:00:00.000Z');
});

test('denies every missing authorization and never calls provider for unapproved queries or exhausted quota', async () => {
  for (const field of ['companyAllows', 'userAllowed', 'providerAuthorized']) {
    const service = new AuthorizedWebSearch({ async authorization() { return { ...permitted, [field]: false }; }, async approvedPublicQuery() { throw Error('unexpected'); } },
      { async reserve() { throw Error('unexpected'); } }, { async search() { throw Error('unexpected'); } });
    await assert.rejects(service.search('o', 'u', 'id'), /not authorized/);
  }
  for (const [query, quota] of [[null, true], ['public', false]]) {
    const service = new AuthorizedWebSearch({ async authorization() { return permitted; }, async approvedPublicQuery() { return query; } },
      { async reserve() { return quota; } }, { async search() { throw Error('unexpected'); } });
    await assert.rejects(service.search('o', 'u', 'id'), /approved public query|quota exceeded/);
  }
});
