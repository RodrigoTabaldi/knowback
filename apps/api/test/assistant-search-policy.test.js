const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chooseNextStep } = require('../dist/assistant/domain/search-policy');
const empty = { roleSufficient: false, departmentSufficient: false, organizationSufficient: false };
const allowed = { companyAllows: true, userAllowed: true, queryApproved: true, providerAuthorized: true };

test('internal authorized evidence takes precedence in role, department, organization order', () => {
  assert.equal(chooseNextStep({ roleSufficient: true, departmentSufficient: true, organizationSufficient: true }, allowed), 'answer_role');
  assert.equal(chooseNextStep({ ...empty, departmentSufficient: true, organizationSufficient: true }, allowed), 'answer_department');
  assert.equal(chooseNextStep({ ...empty, organizationSufficient: true }, allowed), 'answer_organization');
});

test('external search requires every independent authorization and approved query', () => {
  assert.equal(chooseNextStep(empty, allowed), 'search_external');
  for (const key of Object.keys(allowed)) assert.equal(chooseNextStep(empty, { ...allowed, [key]: false }), 'insufficient');
  assert.equal(chooseNextStep(empty, {}), 'insufficient');
});
