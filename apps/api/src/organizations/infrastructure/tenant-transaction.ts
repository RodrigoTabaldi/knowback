import { MikroORM } from '@mikro-orm/postgresql';
import type { Transaction } from '@mikro-orm/core';

/** Caller must authenticate and verify active membership before selecting the tenant. */
export async function withTenantTransaction<T>(
  orm: MikroORM,
  organizationId: string,
  operation: (transaction: Transaction) => Promise<T>,
): Promise<T> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(organizationId)) {
    throw new Error('Invalid organization ID');
  }
  const connection = orm.em.getConnection();
  return connection.transactional(async tx => {
    await connection.execute("select set_config('app.organization_id', ?, true)", [organizationId], 'all', tx);
    return operation(tx);
  });
}
