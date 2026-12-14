const { test } = require('node:test');
const assert = require('node:assert/strict');
const { isAuthorized } = require('../dist/organizations/domain/authorization');
const request = { actorId: 'u1', organizationId: 'org1', permission: 'read' };
const membership = { userId: 'u1', organizationId: 'org1', role: 'member', status: 'active', managedDepartmentIds: [] };

test('authorization fails closed for missing, suspended or cross-tenant membership', () => {
  assert.equal(isAuthorized(null, request), false);
  assert.equal(isAuthorized({ ...membership, status: 'suspended' }, request), false);
  assert.equal(isAuthorized({ ...membership, organizationId: 'org2' }, request), false);
  assert.equal(isAuthorized({ ...membership, userId: 'u2' }, request), false);
  assert.equal(isAuthorized({ ...membership, role: 'platform_admin' }, request), false);
  assert.equal(isAuthorized({ ...membership, userId: '' }, { ...request, actorId: '' }), false);
  assert.equal(isAuthorized({ ...membership, organizationId: '' }, { ...request, organizationId: '' }), false);
});

test('professional or ordinary membership cannot administer or approve', () => {
  assert.equal(isAuthorized(membership, request), true);
  assert.equal(isAuthorized(membership, { ...request, permission: 'administer' }), false);
  assert.equal(isAuthorized(membership, { ...request, permission: 'approve' }), false);
  assert.equal(isAuthorized({ ...membership, role: 'viewer' }, { ...request, permission: 'use_ai' }), false);
});

test('manager elevated actions require an assigned department', () => {
  const manager = { ...membership, role: 'manager', managedDepartmentIds: ['d1'] };
  assert.equal(isAuthorized(manager, { ...request, permission: 'approve' }), false);
  assert.equal(isAuthorized(manager, { ...request, permission: 'approve', departmentId: 'd2' }), false);
  assert.equal(isAuthorized(manager, { ...request, permission: 'approve', departmentId: 'd1' }), true);
});
