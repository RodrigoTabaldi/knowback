import { randomUUID } from 'node:crypto';
import { MikroORM } from '@mikro-orm/postgresql';
import type { Transaction } from '@mikro-orm/core';
import { withTenantTransaction } from '../../organizations/infrastructure/tenant-transaction';
import { canTransition, type KnowledgeStatus } from '../domain/workflow';
import type { KnowledgeEntry, KnowledgeRepository } from '../application/knowledge-repository';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const reviewers = ['owner', 'admin', 'reviewer'];

export class PostgresKnowledge implements KnowledgeRepository {
  constructor(private readonly orm: MikroORM) {}

  private async authorized<T>(org: string, actor: string, operation: (tx: Transaction, role: string) => Promise<T>): Promise<T> {
    if (!uuid.test(org) || !uuid.test(actor)) throw new Error('Invalid request');
    const conn = this.orm.em.getConnection();
    return withTenantTransaction(this.orm, org, async tx => {
      const members = await conn.execute<{ role: string }[]>("select role from organization_memberships where organization_id = ? and user_id = ? and status = 'active' for share", [org, actor], 'all', tx);
      if (!members.length) throw new Error('Forbidden');
      return operation(tx, members[0].role);
    });
  }

  async create(org: string, actor: string, title: string, body: string): Promise<string> {
    const cleanTitle = title.trim(), cleanBody = body.trim();
    if (!cleanTitle || cleanTitle.length > 200 || !cleanBody || cleanBody.length > 20000) throw new Error('Invalid request');
    return this.authorized(org, actor, async (tx, role) => {
      if (!['owner', 'admin', 'manager', 'reviewer', 'contributor', 'member'].includes(role)) throw new Error('Forbidden');
      const id = randomUUID();
      await this.orm.em.getConnection().execute("insert into knowledge_entries (organization_id,id,author_id,title,body,status) values (?, ?, ?, ?, ?, 'draft')", [org, id, actor, cleanTitle, cleanBody], 'run', tx);
      return id;
    });
  }

  async list(org: string, actor: string, query: string, page = 0): Promise<readonly KnowledgeEntry[]> {
    const clean = query.trim();
    if (clean.length > 200 || !Number.isSafeInteger(page) || page < 0 || page > 10000) throw new Error('Invalid request');
    return this.authorized(org, actor, async (tx, role) => {
      const reviewer = reviewers.includes(role);
      return this.orm.em.getConnection().execute('select id, title, body, status, (author_id = ? and status = \'draft\') as can_submit, (? and status = \'pending_review\') as can_review, (? and status = \'approved\') as can_publish from knowledge_entries where organization_id = ? and (status = \'published\' or author_id = ? or (? and status in (\'pending_review\', \'approved\'))) and (? = \'\' or (status = \'published\' and to_tsvector(\'portuguese\', title || \' \' || body) @@ plainto_tsquery(\'portuguese\', ?))) order by created_at desc, id limit 50 offset ?', [actor, reviewer, reviewer, org, actor, reviewer, clean, clean, page * 50], 'all', tx);
    });
  }

  async transition(org: string, actor: string, id: string, target: string): Promise<void> {
    if (!uuid.test(id) || !['pending_review', 'approved', 'published'].includes(target)) throw new Error('Invalid request');
    await this.authorized(org, actor, async (tx, role) => {
      const conn = this.orm.em.getConnection();
      const rows = await conn.execute<{ status: KnowledgeStatus; author_id: string }[]>('select status, author_id from knowledge_entries where organization_id = ? and id = ? for update', [org, id], 'all', tx);
      if (!rows.length) throw new Error('Forbidden');
      if (target === 'pending_review' ? rows[0].author_id !== actor : !reviewers.includes(role)) throw new Error('Forbidden');
      if (!canTransition(rows[0].status, target as KnowledgeStatus)) throw new Error('Invalid request');
      if (target === 'approved') await conn.execute('update knowledge_entries set status = ?, reviewed_by = ?, reviewed_at = now() where organization_id = ? and id = ?', [target, actor, org, id], 'run', tx);
      else if (target === 'published') await conn.execute('update knowledge_entries set status = ?, published_at = now() where organization_id = ? and id = ?', [target, org, id], 'run', tx);
      else await conn.execute('update knowledge_entries set status = ? where organization_id = ? and id = ?', [target, org, id], 'run', tx);
    });
  }
}
