const { test } = require('node:test');
const assert = require('node:assert/strict');
const { canTransition, publishVersion } = require('../dist/knowledge/domain/workflow');
const { canReadKnowledge } = require('../dist/knowledge/domain/visibility');
const member = { userId: 'u1', organizationId: 'org1', role: 'member', status: 'active', managedDepartmentIds: [] };
const item = { organizationId: 'org1', authorId: 'author', status: 'published', visibility: { kind: 'organization' } };
const read = (visibility, membership = member, departments = [], titles = []) => canReadKnowledge({ ...item, visibility }, membership, 'u1', departments, titles);

test('publication requires review and approved candidate', () => {
  assert.equal(canTransition('draft', 'published'), false);
  assert.equal(canTransition('pending_review', 'approved'), true);
  assert.equal(canTransition('approved', 'published'), true);
  assert.equal(canTransition('archived', 'published'), false);
  assert.throws(() => publishVersion({ id: 'new', status: 'pending_review' }, 'old'));
  assert.deepEqual(publishVersion({ id: 'new', status: 'approved' }, 'old'), { publishedId: 'new', previousPublishedId: 'old' });
});

test('visibility requires active membership in the same tenant', () => {
  assert.equal(read({ kind: 'organization' }), true);
  assert.equal(read({ kind: 'organization' }, { ...member, organizationId: 'org2' }), false);
  assert.equal(read({ kind: 'organization' }, { ...member, status: 'suspended' }), false);
  assert.equal(read({ kind: 'organization' }, null), false);
  assert.equal(read({ kind: 'author' }), false);
  assert.equal(canReadKnowledge({ ...item, authorId: 'u1', visibility: { kind: 'author' } }, member, 'u1', [], []), true);
});

test('restricted knowledge requires an explicit matching assignment', () => {
  assert.equal(read({ kind: 'departments', ids: ['d1'] }, member, ['d2']), false);
  assert.equal(read({ kind: 'departments', ids: ['d1'] }, member, ['d1']), true);
  assert.equal(read({ kind: 'job_titles', ids: ['j1'] }, member, [], ['j1']), true);
  assert.equal(read({ kind: 'users', ids: ['u2'] }), false);
  assert.equal(read({ kind: 'users', ids: ['u1'] }), true);
});

test('unpublished versions stay private even when visibility is organization-wide', () => {
  for (const status of ['draft', 'processing', 'pending_review', 'changes_requested', 'approved', 'rejected', 'archived', 'processing_failed']) {
    assert.equal(canReadKnowledge({ ...item, status }, member, 'u1', [], []), false);
    assert.equal(canReadKnowledge({ ...item, status, authorId: 'u1' }, member, 'u1', [], []), true);
  }
});
