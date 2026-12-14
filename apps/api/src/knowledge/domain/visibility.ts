import { isAuthorized, Membership } from '../../organizations/domain/authorization';
import { KnowledgeStatus } from './workflow';

export type Visibility =
  | { readonly kind: 'author' }
  | { readonly kind: 'organization' }
  | { readonly kind: 'departments'; readonly ids: readonly string[] }
  | { readonly kind: 'job_titles'; readonly ids: readonly string[] }
  | { readonly kind: 'users'; readonly ids: readonly string[] };

export interface KnowledgeAccess {
  readonly organizationId: string;
  readonly authorId: string;
  readonly status: KnowledgeStatus;
  readonly visibility: Visibility;
}

/** All membership and department/title assignments must originate from trusted storage. */
export function canReadKnowledge(
  knowledge: KnowledgeAccess,
  membership: Membership | null,
  actorId: string,
  departmentIds: readonly string[],
  jobTitleIds: readonly string[],
): boolean {
  if (!isAuthorized(membership, { actorId, organizationId: knowledge.organizationId, permission: 'read' })) return false;
  // Unpublished versions are private until a separately authorized review flow exists.
  if (knowledge.status !== 'published') return knowledge.authorId === actorId;
  const visibility = knowledge.visibility;
  switch (visibility.kind) {
    case 'author': return actorId === knowledge.authorId;
    case 'organization': return true;
    case 'departments': return visibility.ids.some((id) => departmentIds.includes(id));
    case 'job_titles': return visibility.ids.some((id) => jobTitleIds.includes(id));
    case 'users': return visibility.ids.includes(actorId);
    default: return false;
  }
}
