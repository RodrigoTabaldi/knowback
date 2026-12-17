import { randomUUID } from 'node:crypto';
import { MikroORM } from '@mikro-orm/postgresql';
import type { Transaction } from '@mikro-orm/core';
import { withTenantTransaction } from './tenant-transaction';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const validRoles = ['owner', 'admin', 'manager', 'reviewer', 'contributor', 'member', 'viewer'] as const;
const validStatuses = ['active', 'suspended'] as const;

export interface OrganizationStructure {
  readonly departments: readonly { id: string; name: string }[];
  readonly jobTitles: readonly { id: string; name: string; description: string }[];
}

export interface OrganizationMemberView {
  readonly userId: string;
  readonly fullName: string;
  readonly email: string;
  readonly role: string;
  readonly status: string;
  readonly departmentIds: readonly string[];
  readonly jobTitleIds: readonly string[];
}

export class PostgresOrganizationManagement {
  constructor(private readonly orm: MikroORM) {}

  private async withMember<T>(org: string, actor: string, mode: 'read' | 'write', fn: (tx: Transaction, role: string) => Promise<T>): Promise<T> {
    if (!uuid.test(org) || !uuid.test(actor)) throw new Error('Invalid request');
    const conn = this.orm.em.getConnection();
    return withTenantTransaction(this.orm, org, async tx => {
      const lock = mode === 'write' ? ' for share' : '';
      const rows = await conn.execute<{ role: string }[]>(
        `select role from organization_memberships where organization_id = ? and user_id = ? and status = 'active'${lock}`,
        [org, actor],
        'all',
        tx,
      );
      if (!rows.length) throw new Error('Forbidden');
      return fn(tx, rows[0].role);
    });
  }

  async listStructure(org: string, actor: string): Promise<OrganizationStructure> {
    return this.withMember(org, actor, 'read', async tx => {
      const conn = this.orm.em.getConnection();
      const departments = await conn.execute<{ id: string; name: string }[]>(
        'select id, name from organization_departments where organization_id = ? order by name',
        [org],
        'all',
        tx,
      );
      const jobTitles = await conn.execute<{ id: string; name: string; description: string }[]>(
        'select id, name, description from organization_job_titles where organization_id = ? order by name',
        [org],
        'all',
        tx,
      );
      return { departments, jobTitles };
    });
  }

  async createJobTitle(org: string, actor: string, name: string, description = ''): Promise<string> {
    const cleanName = name.trim();
    const cleanDesc = description.trim();
    if (!cleanName || cleanName.length > 120 || cleanDesc.length > 500) throw new Error('Invalid request');
    return this.withMember(org, actor, 'write', async (tx, role) => {
      if (!['owner', 'admin'].includes(role)) throw new Error('Forbidden');
      const id = randomUUID();
      await this.orm.em.getConnection().execute(
        'insert into organization_job_titles (organization_id, id, name, description) values (?, ?, ?, ?)',
        [org, id, cleanName, cleanDesc],
        'run',
        tx,
      );
      return id;
    });
  }

  async listMembers(org: string, actor: string): Promise<readonly OrganizationMemberView[]> {
    return this.withMember(org, actor, 'read', async (tx, role) => {
      if (!['owner', 'admin'].includes(role)) throw new Error('Forbidden');
      const conn = this.orm.em.getConnection();
      const members = await conn.execute<{ user_id: string; full_name: string; email: string; role: string; status: string }[]>(
        `select m.user_id, u.full_name, u.email, m.role, m.status
         from organization_memberships m
         join identity_users u on u.id = m.user_id
         where m.organization_id = ?
         order by u.full_name, m.user_id
         limit 500`,
        [org],
        'all',
        tx,
      );
      if (!members.length) return [];
      const userIds = members.map(m => m.user_id);
      const depts = await conn.execute<{ user_id: string; department_id: string }[]>(
        'select user_id, department_id from organization_member_departments where organization_id = ? and user_id = any(?::uuid[])',
        [org, userIds],
        'all',
        tx,
      );
      const titles = await conn.execute<{ user_id: string; job_title_id: string }[]>(
        'select user_id, job_title_id from organization_member_titles where organization_id = ? and user_id = any(?::uuid[])',
        [org, userIds],
        'all',
        tx,
      );
      const deptsByUser = new Map<string, string[]>();
      for (const d of depts) {
        const list = deptsByUser.get(d.user_id);
        if (list) list.push(d.department_id);
        else deptsByUser.set(d.user_id, [d.department_id]);
      }
      const titlesByUser = new Map<string, string[]>();
      for (const t of titles) {
        const list = titlesByUser.get(t.user_id);
        if (list) list.push(t.job_title_id);
        else titlesByUser.set(t.user_id, [t.job_title_id]);
      }
      return members.map(m => ({
        userId: m.user_id,
        fullName: m.full_name,
        email: m.email,
        role: m.role,
        status: m.status,
        departmentIds: deptsByUser.get(m.user_id) ?? [],
        jobTitleIds: titlesByUser.get(m.user_id) ?? [],
      }));
    });
  }

  async updateMemberRole(org: string, actor: string, targetUserId: string, newRole: string, newStatus: string): Promise<void> {
    if (!uuid.test(targetUserId) || !validRoles.includes(newRole as (typeof validRoles)[number]) || !validStatuses.includes(newStatus as (typeof validStatuses)[number])) {
      throw new Error('Invalid request');
    }
    await this.withMember(org, actor, 'write', async (tx, actorRole) => {
      if (!['owner', 'admin'].includes(actorRole)) throw new Error('Forbidden');
      const conn = this.orm.em.getConnection();
      const targetRows = await conn.execute<{ role: string; status: string }[]>(
        'select role, status from organization_memberships where organization_id = ? and user_id = ? for update',
        [org, targetUserId],
        'all',
        tx,
      );
      if (!targetRows.length) throw new Error('Invalid request');
      const current = targetRows[0];
      if (actorRole !== 'owner' && (current.role === 'owner' || newRole === 'owner')) throw new Error('Forbidden');
      if (current.role === 'owner' && current.status === 'active' && (newRole !== 'owner' || newStatus !== 'active')) {
        const owners = await conn.execute<{ user_id: string }[]>(
          "select user_id from organization_memberships where organization_id = ? and role = 'owner' and status = 'active' for share",
          [org],
          'all',
          tx,
        );
        if (owners.length <= 1) throw new Error('Invalid request');
      }
      await conn.execute(
        'update organization_memberships set role = ?, status = ? where organization_id = ? and user_id = ?',
        [newRole, newStatus, org, targetUserId],
        'run',
        tx,
      );
    });
  }

  async assignMemberContext(org: string, actor: string, targetUserId: string, departmentIds: readonly string[], jobTitleIds: readonly string[]): Promise<void> {
    if (!uuid.test(targetUserId) || !departmentIds.every(id => uuid.test(id)) || !jobTitleIds.every(id => uuid.test(id))) {
      throw new Error('Invalid request');
    }
    const uniqueDepts = [...new Set(departmentIds)];
    const uniqueTitles = [...new Set(jobTitleIds)];
    await this.withMember(org, actor, 'write', async (tx, actorRole) => {
      if (!['owner', 'admin'].includes(actorRole)) throw new Error('Forbidden');
      const conn = this.orm.em.getConnection();
      const target = await conn.execute<{ user_id: string }[]>(
        'select user_id from organization_memberships where organization_id = ? and user_id = ? for share',
        [org, targetUserId],
        'all',
        tx,
      );
      if (!target.length) throw new Error('Invalid request');
      if (uniqueDepts.length > 0) {
        const validDepts = await conn.execute<{ id: string }[]>(
          'select id from organization_departments where organization_id = ? and id = any(?::uuid[])',
          [org, uniqueDepts],
          'all',
          tx,
        );
        if (validDepts.length !== uniqueDepts.length) throw new Error('Invalid request');
      }
      if (uniqueTitles.length > 0) {
        const validTitles = await conn.execute<{ id: string }[]>(
          'select id from organization_job_titles where organization_id = ? and id = any(?::uuid[])',
          [org, uniqueTitles],
          'all',
          tx,
        );
        if (validTitles.length !== uniqueTitles.length) throw new Error('Invalid request');
      }
      await conn.execute('delete from organization_member_departments where organization_id = ? and user_id = ?', [org, targetUserId], 'run', tx);
      if (uniqueDepts.length > 0) {
        await conn.execute(
          'insert into organization_member_departments (organization_id, user_id, department_id) select ?, ?, unnest(?::uuid[])',
          [org, targetUserId, uniqueDepts],
          'run',
          tx,
        );
      }
      await conn.execute('delete from organization_member_titles where organization_id = ? and user_id = ?', [org, targetUserId], 'run', tx);
      if (uniqueTitles.length > 0) {
        await conn.execute(
          'insert into organization_member_titles (organization_id, user_id, job_title_id) select ?, ?, unnest(?::uuid[])',
          [org, targetUserId, uniqueTitles],
          'run',
          tx,
        );
      }
    });
  }
}
