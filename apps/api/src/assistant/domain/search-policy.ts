/** Policy inputs must come from trusted authorization and retrieval services. */
export interface EvidenceState {
  readonly roleSufficient: boolean;
  readonly departmentSufficient: boolean;
  readonly organizationSufficient: boolean;
}

export interface ExternalSearchPolicy {
  readonly companyAllows: boolean;
  readonly userAllowed: boolean;
  /** True only after a dedicated sensitive-data policy approves the query. */
  readonly queryApproved: boolean;
  readonly providerAuthorized: boolean;
}

export type NextStep = 'answer_role' | 'answer_department' | 'answer_organization' | 'search_external' | 'insufficient';

/** Evidence flags mean sufficient authorized evidence, not just a search hit. */
export function chooseNextStep(evidence: EvidenceState, external: ExternalSearchPolicy): NextStep {
  if (evidence.roleSufficient === true) return 'answer_role';
  if (evidence.departmentSufficient === true) return 'answer_department';
  if (evidence.organizationSufficient === true) return 'answer_organization';
  if (external.companyAllows === true && external.userAllowed === true &&
      external.queryApproved === true && external.providerAuthorized === true) return 'search_external';
  return 'insufficient';
}
