export type KnowledgeStatus = 'draft' | 'processing' | 'pending_review' | 'changes_requested' | 'approved' | 'published' | 'rejected' | 'archived' | 'processing_failed';

const transitions: Readonly<Record<KnowledgeStatus, readonly KnowledgeStatus[]>> = {
  draft: ['processing', 'pending_review', 'archived'],
  processing: ['pending_review', 'processing_failed'],
  processing_failed: ['processing', 'draft', 'archived'],
  pending_review: ['approved', 'changes_requested', 'rejected'],
  changes_requested: ['draft', 'pending_review', 'archived'],
  approved: ['published', 'archived'],
  published: ['archived'],
  rejected: ['draft', 'archived'],
  archived: [],
};

/** A version's state is separate from the currently published version. */
export function canTransition(from: KnowledgeStatus, to: KnowledgeStatus): boolean {
  return Object.hasOwn(transitions, from) && transitions[from].includes(to);
}

export interface VersionState {
  readonly id: string;
  readonly status: KnowledgeStatus;
}

/** Publication replaces the live pointer only after the candidate is approved. */
export function publishVersion(candidate: VersionState, currentPublishedId: string | null): { publishedId: string; previousPublishedId: string | null } {
  if (!candidate.id || candidate.status !== 'approved') throw new Error('Only an approved version can be published');
  return { publishedId: candidate.id, previousPublishedId: currentPublishedId };
}
