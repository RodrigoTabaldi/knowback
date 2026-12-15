const { test } = require('node:test');
const assert = require('node:assert/strict');
const { AuthorizedRetrieval } = require('../dist/assistant/application/authorized-retrieval');

const actor = { actorId: 'user', organizationId: 'org', departmentIds: ['dept'], jobTitleIds: ['role'],
  membership: { userId: 'user', organizationId: 'org', role: 'member', status: 'active', managedDepartmentIds: [] } };
const item = (scope, overrides = {}) => ({ id: scope, versionId: 'v1', scope, scopeId: scope === 'role' ? 'role' : 'dept', text: 'evidência',
  access: { organizationId: 'org', authorId: 'author', status: 'published', visibility: { kind: 'organization' } }, ...overrides });

test('searches scopes in order, expands only when evidence is insufficient', async () => {
  const calls = [];
  const service = new AuthorizedRetrieval({ async search(_actor, scope) { calls.push(scope); return [item(scope)]; } },
    { async sufficient(_question, evidence) { return evidence.length >= 2; } });
  assert.deepEqual((await service.find(actor, 'Como resolver?', 'organization')).map(e => e.scope), ['role', 'department']);
  assert.deepEqual(calls, ['role', 'department']);
});

test('filters other tenants, unauthorized scopes, drafts and restricted sources before evaluation', async () => {
  const candidates = [item('role', { access: { ...item('role').access, organizationId: 'other' } }),
    item('role', { scopeId: 'other' }), item('role', { access: { ...item('role').access, status: 'draft' } }),
    item('role', { access: { ...item('role').access, visibility: { kind: 'users', ids: ['other'] } } })];
  const service = new AuthorizedRetrieval({ async search() { return candidates; } }, { async sufficient() { throw Error('must not evaluate'); } });
  assert.deepEqual(await service.find(actor, 'Pergunta', 'role'), []);
});

test('denies revoked or unauthorized membership before accessing repository', async () => {
  const service = new AuthorizedRetrieval({ async search() { throw Error('must not search'); } }, { async sufficient() { return true; } });
  await assert.rejects(service.find({ ...actor, membership: { ...actor.membership, status: 'suspended' } }, 'Pergunta', 'organization'));
  await assert.rejects(service.find({ ...actor, membership: { ...actor.membership, role: 'viewer' } }, 'Pergunta', 'organization'));
});
