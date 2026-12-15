export const KNOWLEDGE_REPOSITORY = Symbol('KNOWLEDGE_REPOSITORY');

export interface KnowledgeEntry {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly status: string;
  readonly version?: number;
  readonly visibility?: string;
  readonly department_id?: string | null;
  readonly job_title_id?: string | null;
  readonly created_at?: string;
  readonly can_submit: boolean;
  readonly can_review: boolean;
  readonly can_publish: boolean;
  readonly can_edit?: boolean;
}

export interface KnowledgeCreateOptions {
  readonly visibility?: 'organization' | 'department' | 'job_title' | 'private';
  readonly departmentId?: string | null;
  readonly jobTitleId?: string | null;
}

/** Implementations must authorize the current actor and tenant for every operation. */
export interface KnowledgeRepository {
  create(org: string, actor: string, title: string, body: string, options?: KnowledgeCreateOptions): Promise<string>;
  update?(org: string, actor: string, id: string, title: string, body: string, options?: KnowledgeCreateOptions): Promise<void>;
  list(org: string, actor: string, query: string, page?: number, cursor?: string): Promise<readonly KnowledgeEntry[]>;
  transition(org: string, actor: string, id: string, target: string): Promise<void>;
}
