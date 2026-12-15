export interface TrainingStep {
  readonly id: string;
  readonly required: boolean;
}

export interface TrainingProgress {
  readonly total: number;
  readonly completed: number;
  readonly requiredTotal: number;
  readonly requiredCompleted: number;
  /** An empty path has no measurable completion. */
  readonly percent: number | null;
  readonly requiredComplete: boolean;
}

/** Inputs must be read from a currently authorized, persisted path and its current progress. */
export function calculateTrainingProgress(steps: readonly TrainingStep[], completedStepIds: readonly string[]): TrainingProgress {
  if (steps.some((step) => !step.id || typeof step.required !== 'boolean') || completedStepIds.some((id) => !id)) {
    throw new Error('Invalid training progress');
  }
  const ids = new Set(steps.map((step) => step.id));
  if (ids.size !== steps.length) throw new Error('Duplicate training step');
  const completedIds = new Set(completedStepIds);
  const completed = steps.filter((step) => completedIds.has(step.id)).length;
  const requiredSteps = steps.filter((step) => step.required);
  const requiredCompleted = requiredSteps.filter((step) => completedIds.has(step.id)).length;
  return {
    total: steps.length, completed, requiredTotal: requiredSteps.length, requiredCompleted,
    percent: steps.length ? Math.round(completed * 100 / steps.length) : null,
    requiredComplete: steps.length > 0 && requiredCompleted === requiredSteps.length,
  };
}
