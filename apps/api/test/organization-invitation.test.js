const { test } = require('node:test');
const assert = require('node:assert/strict');
const { invitationEligibility } = require('../dist/organizations/domain/invitation');
const { DEFAULT_DEPARTMENTS, JOB_TITLE_TEMPLATES } = require('../dist/organizations/domain/catalog');
const now = new Date('2026-01-01T00:00:00Z');
const invitation = { organizationId: 'org1', expiresAt: new Date('2026-01-02T00:00:00Z'), revokedAt: null, maxUses: 2, uses: 0, allowedEmailDomain: 'example.com', approvalRequired: false };
const check = (changes, email = 'u@example.com', time = now) => invitationEligibility({ ...invitation, ...changes }, email, time);

test('invitation enforces expiry, revocation and usage limits', () => {
  assert.equal(check({}), 'eligible');
  assert.equal(check({ expiresAt: now }), 'invalid');
  assert.equal(check({ revokedAt: now }), 'invalid');
  assert.equal(check({ uses: 2 }), 'invalid');
  assert.equal(check({ uses: -1 }), 'invalid');
  assert.equal(check({ maxUses: 0 }), 'invalid');
  assert.equal(check({}, 'u@example.com', new Date('invalid')), 'invalid');
});
test('invitation matches an exact domain and preserves approval requirement', () => {
  assert.equal(check({}, 'u@EXAMPLE.COM'), 'eligible');
  assert.equal(check({}, 'u@evil-example.com'), 'invalid');
  assert.equal(check({}, 'u@sub.example.com'), 'invalid');
  assert.equal(check({}, 'u@@example.com'), 'invalid');
  assert.equal(check({ approvalRequired: true }), 'pending_approval');
});
test('catalog contains distinct default department and title names', () => {
  assert.equal(DEFAULT_DEPARTMENTS.length, 14);
  assert.equal(new Set(DEFAULT_DEPARTMENTS).size, DEFAULT_DEPARTMENTS.length);
  assert.equal(new Set(JOB_TITLE_TEMPLATES).size, JOB_TITLE_TEMPLATES.length);
  assert.ok(JOB_TITLE_TEMPLATES.includes('Engenheiro de software'));
});
