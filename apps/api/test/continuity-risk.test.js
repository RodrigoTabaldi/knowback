const { test } = require('node:test');
const assert = require('node:assert/strict');
const { assessContinuityRisk } = require('../dist/risk/domain/continuity-risk');

const complete = { criticalProcessesWithoutDocumentation: 0, processesWithoutOwner: 0, rolesWithoutDocumentation: 0,
  criticalProcessesWithSingleMaintainer: 0, outdatedKnowledge: 0, recurringUnansweredTopics: 0 };

test('classifies risk using transparent prioritized facts and returns explanations', () => {
  assert.equal(assessContinuityRisk(complete).level, 'low');
  assert.equal(assessContinuityRisk({ ...complete, outdatedKnowledge: 1 }).level, 'moderate');
  assert.equal(assessContinuityRisk({ ...complete, processesWithoutOwner: 1 }).level, 'high');
  const result = assessContinuityRisk({ ...complete, criticalProcessesWithoutDocumentation: 1, outdatedKnowledge: 2 });
  assert.equal(result.level, 'critical');
  assert.deepEqual(result.factors, ['critical_process_without_documentation', 'outdated_knowledge']);
  assert.equal(result.criteriaVersion, 'continuity-risk-v1');
});

test('missing data is explicit and cannot hide a known serious risk', () => {
  assert.equal(assessContinuityRisk({ ...complete, outdatedKnowledge: null }).level, 'insufficient_data');
  assert.equal(assessContinuityRisk({ ...complete, outdatedKnowledge: null, criticalProcessesWithSingleMaintainer: 1 }).level, 'high');
  assert.deepEqual(assessContinuityRisk({ ...complete, outdatedKnowledge: null }).missing, ['outdatedKnowledge']);
  for (const value of [-1, 1.5, NaN, Infinity]) assert.throws(() => assessContinuityRisk({ ...complete, outdatedKnowledge: value }));
});
