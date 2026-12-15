import { canReadKnowledge, KnowledgeAccess } from '../../knowledge/domain/visibility';
import { isAuthorized, Membership } from '../../organizations/domain/authorization';

export type RetrievalScope = 'role' | 'department' | 'organization';

/** All fields are loaded from trusted storage; clients may not supply these values. */
export interface RetrievalActor {
  readonly actorId: string;
  readonly organizationId: string;
  readonly membership: Membership | null;
  readonly departmentIds: readonly string[];
  readonly jobTitleIds: readonly string[];
}

export interface RetrievedEvidence {
  readonly id: string;
  readonly versionId: string;
  readonly scope: RetrievalScope;
  readonly scopeId?: string;
  readonly text: string;
  readonly access: KnowledgeAccess;
}

export interface RetrievalRepository {
  /** Must filter tenant, current version and permissions before retrieving text. */
  search(actor: RetrievalActor, scope: RetrievalScope, query: string): Promise<readonly RetrievedEvidence[]>;
}

export interface EvidenceEvaluator {
  /** Must evaluate actual relevance and sufficiency, not merely the number of results. */
  sufficient(question: string, evidence: readonly RetrievedEvidence[]): Promise<boolean>;
}

export class AuthorizedRetrieval {
  constructor(private readonly repository: RetrievalRepository, private readonly evaluator: EvidenceEvaluator) {}

  async find(actor: RetrievalActor, question: string, maxScope: RetrievalScope): Promise<readonly RetrievedEvidence[]> {
    if (!question.trim() || question.length > 4000 ||
        !isAuthorized(actor.membership, { actorId: actor.actorId, organizationId: actor.organizationId, permission: 'use_ai' })) {
      throw new Error('Invalid or unauthorized retrieval');
    }
    const scopes: readonly RetrievalScope[] = ['role', 'department', 'organization'];
    const last = scopes.indexOf(maxScope);
    if (last < 0) throw new Error('Invalid retrieval scope');
    const evidence: RetrievedEvidence[] = [];
    const seen = new Set<string>();
    for (const scope of scopes.slice(0, last + 1)) {
      if ((scope === 'role' && !actor.jobTitleIds.length) || (scope === 'department' && !actor.departmentIds.length)) continue;
      const candidates = await this.repository.search(actor, scope, question);
      for (const item of candidates) {
        if (item.scope !== scope || !item.id || !item.versionId || !item.text ||
            item.access.status !== 'published' || item.access.organizationId !== actor.organizationId ||
            (scope === 'role' && (!item.scopeId || !actor.jobTitleIds.includes(item.scopeId))) ||
            (scope === 'department' && (!item.scopeId || !actor.departmentIds.includes(item.scopeId))) ||
            !canReadKnowledge(item.access, actor.membership, actor.actorId, actor.departmentIds, actor.jobTitleIds)) continue;
        const key = JSON.stringify([item.id, item.versionId]);
        if (!seen.has(key)) { seen.add(key); evidence.push(item); }
      }
      if (evidence.length && await this.evaluator.sufficient(question, evidence)) return evidence;
    }
    return [];
  }
}
