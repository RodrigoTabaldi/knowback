import { randomUUID } from 'node:crypto';
import { MikroORM } from '@mikro-orm/postgresql';
import { withTenantTransaction } from '../../organizations/infrastructure/tenant-transaction';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const reasons = new Set(['departure', 'role_change', 'vacation', 'leave', 'transfer', 'replacement', 'project_end']);

/** Interview metadata is private to its creator and subject. */
export class PostgresContinuity {
  constructor(private readonly orm: MikroORM) {}

  async list(organizationId: string, actorId: string): Promise<readonly { id: string; reason: string; status: string }[]> {
    if (!uuid.test(organizationId) || !uuid.test(actorId)) throw new Error('Invalid request');
    const conn = this.orm.em.getConnection();
    return withTenantTransaction(this.orm, organizationId, async tx => {
      const membership = await conn.execute<{ user_id: string }[]>("select user_id from organization_memberships where organization_id = ? and user_id = ? and status = 'active' for share", [organizationId, actorId], 'all', tx);
      if (!membership.length) throw new Error('Forbidden');
      return conn.execute<{ id: string; reason: string; status: string }[]>('select id, reason, status from continuity_interviews where organization_id = ? and (subject_user_id = ? or created_by = ?) order by created_at desc, id', [organizationId, actorId, actorId], 'all', tx);
    });
  }

  async create(organizationId: string, actorId: string, subjectUserId: string, reason: string): Promise<string> {
    if (!uuid.test(organizationId) || !uuid.test(actorId) || !uuid.test(subjectUserId) || !reasons.has(reason)) throw new Error('Invalid request');
    const conn = this.orm.em.getConnection();
    return withTenantTransaction(this.orm, organizationId, async tx => {
      const members = await conn.execute<{ role: string }[]>("select role from organization_memberships where organization_id = ? and user_id = ? and status = 'active' for share", [organizationId, actorId], 'all', tx);
      if (!members.length || (subjectUserId !== actorId && !['owner', 'admin'].includes(members[0].role))) throw new Error('Forbidden');
      const subject = await conn.execute<{ user_id: string }[]>("select user_id from organization_memberships where organization_id = ? and user_id = ? and status = 'active' for share", [organizationId, subjectUserId], 'all', tx);
      if (!subject.length) throw new Error('Invalid request');
      const id = randomUUID();
      await conn.execute("insert into continuity_interviews (organization_id,id,subject_user_id,created_by,reason,status) values (?, ?, ?, ?, ?, 'draft')", [organizationId, id, subjectUserId, actorId, reason], 'run', tx);
      return id;
    });
  }
}
