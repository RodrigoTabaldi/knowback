export type RiskLevel = 'low' | 'moderate' | 'high' | 'critical' | 'insufficient_data';
export type RiskFactor = 'critical_process_without_documentation' | 'process_without_owner' |
  'role_without_documentation' | 'knowledge_concentration' | 'outdated_knowledge' | 'recurring_unanswered_questions';

/** Aggregate facts must be computed from authorized current tenant data, never from an LLM. */
export interface ContinuityRiskFacts {
  readonly criticalProcessesWithoutDocumentation: number | null;
  readonly processesWithoutOwner: number | null;
  readonly rolesWithoutDocumentation: number | null;
  readonly criticalProcessesWithSingleMaintainer: number | null;
  readonly outdatedKnowledge: number | null;
  readonly recurringUnansweredTopics: number | null;
}

export interface ContinuityRiskAssessment {
  readonly level: RiskLevel;
  readonly factors: readonly RiskFactor[];
  readonly missing: readonly (keyof ContinuityRiskFacts)[];
  readonly criteriaVersion: 'continuity-risk-v1';
}

/** An observed risk is never downgraded because another input is missing. */
export function assessContinuityRisk(facts: ContinuityRiskFacts): ContinuityRiskAssessment {
  const keys: readonly (keyof ContinuityRiskFacts)[] = [
    'criticalProcessesWithoutDocumentation', 'processesWithoutOwner', 'rolesWithoutDocumentation',
    'criticalProcessesWithSingleMaintainer', 'outdatedKnowledge', 'recurringUnansweredTopics',
  ];
  const missing: (keyof ContinuityRiskFacts)[] = [];
  for (const key of keys) {
    const value = facts[key];
    if (value === null || value === undefined) missing.push(key);
    else if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid risk facts');
  }
  const factors: RiskFactor[] = [];
  if (facts.criticalProcessesWithoutDocumentation) factors.push('critical_process_without_documentation');
  if (facts.processesWithoutOwner) factors.push('process_without_owner');
  if (facts.rolesWithoutDocumentation) factors.push('role_without_documentation');
  if (facts.criticalProcessesWithSingleMaintainer) factors.push('knowledge_concentration');
  if (facts.outdatedKnowledge) factors.push('outdated_knowledge');
  if (facts.recurringUnansweredTopics) factors.push('recurring_unanswered_questions');
  let level: RiskLevel;
  if (facts.criticalProcessesWithoutDocumentation) level = 'critical';
  else if (facts.processesWithoutOwner || facts.criticalProcessesWithSingleMaintainer) level = 'high';
  else if (missing.length) level = 'insufficient_data';
  else if (factors.length) level = 'moderate';
  else level = 'low';
  return { level, factors, missing, criteriaVersion: 'continuity-risk-v1' };
}
