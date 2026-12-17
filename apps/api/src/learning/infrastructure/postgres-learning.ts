import { randomUUID } from 'node:crypto';
import { MikroORM } from '@mikro-orm/postgresql';
import { withTenantTransaction } from '../../organizations/infrastructure/tenant-transaction';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Actor ID must be obtained from the authenticated session. */
export class PostgresLearning {
  constructor(private readonly orm: MikroORM) {}

  async list(organizationId: string, actorId: string): Promise<readonly { id: string; title: string; status: string }[]> {
    if (!uuid.test(organizationId) || !uuid.test(actorId)) throw new Error('Invalid request');
    const conn = this.orm.em.getConnection();
    return withTenantTransaction(this.orm, organizationId, async tx => {
      const members = await conn.execute<{ role: string }[]>("select role from organization_memberships where organization_id = ? and user_id = ? and status = 'active'", [organizationId, actorId], 'all', tx);
      if (!members.length) throw new Error('Forbidden');
      // Department membership is not modeled yet. Do not disclose scoped paths to ordinary users.
      if (!['owner', 'admin'].includes(members[0].role)) throw new Error('Forbidden');
      return conn.execute<{ id: string; title: string; status: string }[]>('select id, title, status from learning_paths where organization_id = ? order by created_at desc, id limit 200', [organizationId], 'all', tx);
    });
  }

  async create(organizationId: string, actorId: string, title: string, departmentId: string | null, jobTitleId: string | null): Promise<string> {
    const clean = typeof title === 'string' ? title.trim() : '';
    if (!uuid.test(organizationId) || !uuid.test(actorId) || !clean || clean.length > 200 ||
        (!departmentId && !jobTitleId) || (departmentId !== null && !uuid.test(departmentId)) ||
        (jobTitleId !== null && !uuid.test(jobTitleId))) throw new Error('Invalid request');
    const conn = this.orm.em.getConnection();
    return withTenantTransaction(this.orm, organizationId, async tx => {
      const members = await conn.execute<{ role: string }[]>("select role from organization_memberships where organization_id = ? and user_id = ? and status = 'active' for share", [organizationId, actorId], 'all', tx);
      if (!members.length || !['owner', 'admin'].includes(members[0].role)) throw new Error('Forbidden');
      if (departmentId !== null) {
        const departments = await conn.execute<{ id: string }[]>('select id from organization_departments where organization_id = ? and id = ? for share', [organizationId, departmentId], 'all', tx);
        if (!departments.length) throw new Error('Invalid request');
      }
      if (jobTitleId !== null) {
        const titles = await conn.execute<{ id: string }[]>('select id from organization_job_titles where organization_id = ? and id = ? for share', [organizationId, jobTitleId], 'all', tx);
        if (!titles.length) throw new Error('Invalid request');
      }
      const id = randomUUID();
      await conn.execute("insert into learning_paths (organization_id,id,title,department_id,job_title_id,status,created_by) values (?, ?, ?, ?, ?, 'draft', ?)", [organizationId, id, clean, departmentId, jobTitleId, actorId], 'run', tx);
      return id;
    });
  }
}
