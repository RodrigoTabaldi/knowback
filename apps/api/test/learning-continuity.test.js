const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calculateTrainingProgress } = require('../dist/learning/domain/training-path');
const { canTransitionInterview, prepareInterviewDraft, INTERVIEW_GUIDANCE } = require('../dist/continuity/domain/interview');

test('training progress ignores duplicate and obsolete completions and treats empty paths as unmeasurable', () => {
  const steps = [{ id: 'a', required: true }, { id: 'b', required: false }];
  assert.deepEqual(calculateTrainingProgress(steps, ['a', 'a', 'old']), {
    total: 2, completed: 1, requiredTotal: 1, requiredCompleted: 1, percent: 50, requiredComplete: true,
  });
  assert.equal(calculateTrainingProgress([], []).percent, null);
  assert.equal(calculateTrainingProgress([], []).requiredComplete, false);
  assert.throws(() => calculateTrainingProgress([...steps, steps[0]], []));
});

test('interviews cannot skip or reverse states and generated content remains a draft', () => {
  assert.equal(canTransitionInterview('draft', 'completed'), false);
  assert.equal(canTransitionInterview('draft', 'in_progress'), true);
  assert.equal(canTransitionInterview('completed', 'in_progress'), false);
  assert.throws(() => prepareInterviewDraft('i', 'in_progress', 'Content'));
  assert.deepEqual(prepareInterviewDraft('i', 'completed', ' Content '), { status: 'draft', sourceInterviewId: 'i', body: 'Content' });
  assert.match(INTERVIEW_GUIDANCE, /Não solicite senhas/);
  assert.match(INTERVIEW_GUIDANCE, /não publique/);
});
