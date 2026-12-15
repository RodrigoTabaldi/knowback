export const KNOWLEDGE_REPOSITORY = Symbol('KNOWLEDGE_REPOSITORY');

export interface KnowledgeEntry {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly status: string;
  readonly can_submit: boolean;
  readonly can_review: boolean;
  readonly can_publish: boolean;
}

/** Implementations must authorize the current actor and tenant for every operation. */
export interface KnowledgeRepository {
  create(org: string, actor: string, title: string, body: string): Promise<string>;
  list(org: string, actor: string, query: string, page?: number): Promise<readonly KnowledgeEntry[]>;
  transition(org: string, actor: string, id: string, target: string): Promise<void>;
}
