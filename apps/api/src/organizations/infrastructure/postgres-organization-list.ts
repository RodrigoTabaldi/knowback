import { MikroORM } from '@mikro-orm/postgresql';

/** The user id must originate from a validated session, never the request body. */
export class PostgresOrganizationList {
  constructor(private readonly orm: MikroORM) {}

  async list(userId: string): Promise<readonly { id: string; name: string; slug: string; role: string }[]> {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) throw new Error('Invalid user');
    const conn = this.orm.em.getConnection();
    return conn.transactional(async tx => {
      await conn.execute("select set_config('app.user_id', ?, true)", [userId], 'all', tx);
      return conn.execute<{ id: string; name: string; slug: string; role: string }[]>(
        "select o.id, o.name, o.slug, m.role from organizations o join organization_memberships m on m.organization_id = o.id where m.user_id = ? and m.status = 'active' order by o.name, o.id",
        [userId], 'all', tx,
      );
    });
  }
}
