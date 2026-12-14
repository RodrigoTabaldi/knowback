import { randomUUID } from 'node:crypto';
import { MikroORM } from '@mikro-orm/postgresql';
import { DEFAULT_DEPARTMENTS } from '../domain/catalog';
import { withTenantTransaction } from './tenant-transaction';

/** Actor identity must come from an authenticated session. */
export class PostgresOrganizationCreator {
  constructor(private readonly orm: MikroORM) {}

  async create(actorId: string, name: string, slug: string): Promise<string> {
    const cleanName = name.trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(actorId) ||
        !cleanName || cleanName.length > 200 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80) {
      throw new Error('Invalid organization');
    }
    const organizationId = randomUUID();
    const connection = this.orm.em.getConnection();
    await withTenantTransaction(this.orm, organizationId, async tx => {
      await connection.execute('insert into organizations (id, name, slug) values (?, ?, ?)', [organizationId, cleanName, slug], 'run', tx);
      await connection.execute("insert into organization_memberships (organization_id, user_id, role, status) values (?, ?, 'owner', 'active')", [organizationId, actorId], 'run', tx);
      for (const department of DEFAULT_DEPARTMENTS) {
        await connection.execute('insert into organization_departments (organization_id, id, name) values (?, ?, ?)', [organizationId, randomUUID(), department], 'run', tx);
      }
    });
    return organizationId;
  }
}
