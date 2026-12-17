import { randomUUID } from 'node:crypto';
import { MikroORM } from '@mikro-orm/postgresql';
import type { Transaction } from '@mikro-orm/core';
import { withTenantTransaction } from '../../organizations/infrastructure/tenant-transaction';
import { canTransition, type KnowledgeStatus } from '../domain/workflow';
import type { KnowledgeCreateOptions, KnowledgeEntry, KnowledgeRepository } from '../application/knowledge-repository';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const reviewers = ['owner', 'admin', 'reviewer'];
const validVisibilities = ['organization', 'department', 'job_title', 'private'] as const;

export class PostgresKnowledge implements KnowledgeRepository {
  constructor(private readonly orm: MikroORM, private readonly readOrm: MikroORM = orm) {}

  private async authorized<T>(org: string, actor: string, mode: 'read' | 'write', operation: (tx: Transaction, role: string, conn: ReturnType<MikroORM['em']['getConnection']>) => Promise<T>): Promise<T> {
    if (!uuid.test(org) || !uuid.test(actor)) throw new Error('Invalid request');
    const primaryConn = this.orm.em.getConnection();
    if (mode === 'read' && this.readOrm !== this.orm) {
      // Always verify active membership and role on the primary so revocations take effect immediately.
      const role = await withTenantTransaction(this.orm, org, async tx => {
        const members = await primaryConn.execute<{ role: string }[]>(
          "select role from organization_memberships where organization_id = ? and user_id = ? and status = 'active'",
          [org, actor],
          'all',
          tx,
        );
        if (!members.length) throw new Error('Forbidden');
        return members[0].role;
      });
      const readConn = this.readOrm.em.getConnection();
      return withTenantTransaction(this.readOrm, org, tx => operation(tx, role, readConn));
    }
    return withTenantTransaction(this.orm, org, async tx => {
      const lock = mode === 'write' ? ' for share' : '';
      const members = await primaryConn.execute<{ role: string }[]>(
        `select role from organization_memberships where organization_id = ? and user_id = ? and status = 'active'${lock}`,
        [org, actor],
        'all',
        tx,
      );
      if (!members.length) throw new Error('Forbidden');
      return operation(tx, members[0].role, primaryConn);
    });
  }

  private async validateScope(tx: Transaction, org: string, options?: KnowledgeCreateOptions) {
    const visibility = options?.visibility ?? 'organization';
    if (!validVisibilities.includes(visibility)) throw new Error('Invalid request');
    const departmentId = options?.departmentId ?? null;
    const jobTitleId = options?.jobTitleId ?? null;
    if (departmentId !== null && !uuid.test(departmentId)) throw new Error('Invalid request');
    if (jobTitleId !== null && !uuid.test(jobTitleId)) throw new Error('Invalid request');
    if (visibility === 'department' && !departmentId) throw new Error('Invalid request');
    if (visibility === 'job_title' && !jobTitleId) throw new Error('Invalid request');
    const conn = this.orm.em.getConnection();
    if (departmentId) {
      const dept = await conn.execute<{ id: string }[]>('select id from organization_departments where organization_id = ? and id = ?', [org, departmentId], 'all', tx);
      if (!dept.length) throw new Error('Invalid request');
    }
    if (jobTitleId) {
      const title = await conn.execute<{ id: string }[]>('select id from organization_job_titles where organization_id = ? and id = ?', [org, jobTitleId], 'all', tx);
      if (!title.length) throw new Error('Invalid request');
    }
    return {
      visibility,
      departmentId: visibility === 'department' ? departmentId : null,
      jobTitleId: visibility === 'job_title' ? jobTitleId : null,
    };
  }

  async create(org: string, actor: string, title: string, body: string, options?: KnowledgeCreateOptions): Promise<string> {
    const cleanTitle = title.trim(), cleanBody = body.trim();
    if (!cleanTitle || cleanTitle.length > 200 || !cleanBody || cleanBody.length > 20000) throw new Error('Invalid request');
    return this.authorized(org, actor, 'write', async (tx, role) => {
      if (!['owner', 'admin', 'manager', 'reviewer', 'contributor', 'member'].includes(role)) throw new Error('Forbidden');
      const scope = await this.validateScope(tx, org, options);
      const id = randomUUID();
      await this.orm.em.getConnection().execute(
        "insert into knowledge_entries (organization_id,id,author_id,title,body,status,visibility,department_id,job_title_id,version) values (?, ?, ?, ?, ?, 'draft', ?, ?, ?, 1)",
        [org, id, actor, cleanTitle, cleanBody, scope.visibility, scope.departmentId, scope.jobTitleId],
        'run',
        tx,
      );
      return id;
    });
  }

  async update(org: string, actor: string, id: string, title: string, body: string, options?: KnowledgeCreateOptions): Promise<void> {
    const cleanTitle = title.trim(), cleanBody = body.trim();
    if (!uuid.test(id) || !cleanTitle || cleanTitle.length > 200 || !cleanBody || cleanBody.length > 20000) throw new Error('Invalid request');
    await this.authorized(org, actor, 'write', async (tx, role) => {
      const conn = this.orm.em.getConnection();
      const rows = await conn.execute<{ status: KnowledgeStatus; author_id: string }[]>(
        'select status, author_id from knowledge_entries where organization_id = ? and id = ? for update',
        [org, id],
        'all',
        tx,
      );
      if (!rows.length) throw new Error('Forbidden');
      const isAuthor = rows[0].author_id === actor;
      const isAdmin = ['owner', 'admin'].includes(role);
      if (!isAuthor && !isAdmin) throw new Error('Forbidden');
      if (rows[0].status === 'pending_review' && !isAdmin) throw new Error('Invalid request');
      const scope = await this.validateScope(tx, org, options);
      const incrementVersion = rows[0].status === 'published' || rows[0].status === 'approved';
      await conn.execute(
        `update knowledge_entries
         set title = ?, body = ?, visibility = ?, department_id = ?, job_title_id = ?,
             status = 'draft',
             version = case when ? then version + 1 else version end,
             reviewed_by = case when ? then null else reviewed_by end,
             reviewed_at = case when ? then null else reviewed_at end,
             published_at = case when ? then null else published_at end,
             updated_at = now()
         where organization_id = ? and id = ?`,
        [cleanTitle, cleanBody, scope.visibility, scope.departmentId, scope.jobTitleId, incrementVersion, incrementVersion, incrementVersion, incrementVersion, org, id],
        'run',
        tx,
      );
    });
  }

  async list(org: string, actor: string, query: string, page = 0, cursor?: string): Promise<readonly KnowledgeEntry[]> {
    const clean = query.trim();
    if (clean.length > 200 || !Number.isSafeInteger(page) || page < 0 || page > 10000) throw new Error('Invalid request');
    let cursorTime: string | null = null;
    let cursorId: string | null = null;
    if (cursor !== undefined && cursor !== '') {
      const parts = cursor.split('|');
      if (parts.length !== 2 || !uuid.test(parts[1]) || Number.isNaN(Date.parse(parts[0]))) throw new Error('Invalid request');
      cursorTime = new Date(parts[0]).toISOString();
      cursorId = parts[1];
    }
    return this.authorized(org, actor, 'read', async (tx, role, conn) => {
      const reviewer = reviewers.includes(role);
      const isAdmin = ['owner', 'admin'].includes(role);
      const params: unknown[] = [actor, reviewer, reviewer, actor, isAdmin, org];

      const publishedVisibilityClause = isAdmin
        ? 'true'
        : `(
            k.visibility = 'organization'
            or k.author_id = ?
            or (k.visibility = 'department' and exists (
              select 1 from organization_member_departments d
              where d.organization_id = k.organization_id and d.user_id = ? and d.department_id = k.department_id
            ))
            or (k.visibility = 'job_title' and exists (
              select 1 from organization_member_titles t
              where t.organization_id = k.organization_id and t.user_id = ? and t.job_title_id = k.job_title_id
            ))
          )`;

      let filterClause: string;
      if (clean !== '') {
        if (!isAdmin) params.push(actor, actor, actor);
        params.push(clean);
        filterClause = `k.status = 'published' and ${publishedVisibilityClause} and k.search_vector @@ plainto_tsquery('portuguese', ?)`;
      } else if (isAdmin) {
        params.push(actor);
        filterClause = `(k.status in ('published', 'pending_review', 'approved') or k.author_id = ?)`;
      } else if (reviewer) {
        params.push(actor, actor, actor, actor);
        filterClause = `(
          k.author_id = ?
          or k.status in ('pending_review', 'approved')
          or (k.status = 'published' and ${publishedVisibilityClause})
        )`;
      } else {
        params.push(actor, actor, actor, actor);
        filterClause = `(
          k.author_id = ?
          or (k.status = 'published' and ${publishedVisibilityClause})
        )`;
      }

      const baseSelect = `select k.id, k.title, k.body, k.status, k.version, k.visibility, k.department_id, k.job_title_id, k.created_at,
        (k.author_id = ? and k.status = 'draft') as can_submit,
        (? and k.status = 'pending_review') as can_review,
        (? and k.status = 'approved') as can_publish,
        (k.author_id = ? or ?) as can_edit
        from knowledge_entries k
        where k.organization_id = ?
        and ${filterClause}`;

      if (cursorTime !== null && cursorId !== null) {
        params.push(cursorTime, cursorId);
        return conn.execute(
          `${baseSelect} and (k.created_at, k.id) < (?::timestamptz, ?::uuid) order by k.created_at desc, k.id desc limit 50`,
          params,
          'all',
          tx,
        );
      }
      params.push(page * 50);
      return conn.execute(
        `${baseSelect} order by k.created_at desc, k.id desc limit 50 offset ?`,
        params,
        'all',
        tx,
      );
    });
  }

  async transition(org: string, actor: string, id: string, target: string): Promise<void> {
    if (!uuid.test(id) || !['pending_review', 'approved', 'published'].includes(target)) throw new Error('Invalid request');
    await this.authorized(org, actor, 'write', async (tx, role) => {
      const conn = this.orm.em.getConnection();
      const rows = await conn.execute<{ status: KnowledgeStatus; author_id: string }[]>(
        'select status, author_id from knowledge_entries where organization_id = ? and id = ? for update',
        [org, id],
        'all',
        tx,
      );
      if (!rows.length) throw new Error('Forbidden');
      if (target === 'pending_review' ? rows[0].author_id !== actor : !reviewers.includes(role)) throw new Error('Forbidden');
      if (!canTransition(rows[0].status, target as KnowledgeStatus)) throw new Error('Invalid request');
      if (target === 'approved') await conn.execute('update knowledge_entries set status = ?, reviewed_by = ?, reviewed_at = now() where organization_id = ? and id = ?', [target, actor, org, id], 'run', tx);
      else if (target === 'published') await conn.execute('update knowledge_entries set status = ?, published_at = now() where organization_id = ? and id = ?', [target, org, id], 'run', tx);
      else await conn.execute('update knowledge_entries set status = ? where organization_id = ? and id = ?', [target, org, id], 'run', tx);
    });
  }
}
