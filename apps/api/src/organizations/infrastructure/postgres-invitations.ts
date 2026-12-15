import { randomUUID } from 'node:crypto';
import { MikroORM } from '@mikro-orm/postgresql';
import { createOpaqueToken, digestOpaqueToken } from '../../identity/domain/opaque-token';
import { withTenantTransaction } from './tenant-transaction';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const tokenFormat = /^[A-Za-z0-9_-]{43}$/;

export class PostgresInvitations {
  constructor(private readonly orm: MikroORM) {}

  async create(organizationId: string, actorId: string): Promise<string> {
    if (!uuid.test(organizationId) || !uuid.test(actorId)) throw new Error('Invalid request');
    const conn = this.orm.em.getConnection(), token = createOpaqueToken();
    await withTenantTransaction(this.orm, organizationId, async tx => {
      const members = await conn.execute<{ role: string }[]>("select role from organization_memberships where organization_id = ? and user_id = ? and status = 'active' for share", [organizationId, actorId], 'all', tx);
      if (!members.length || !['owner', 'admin'].includes(members[0].role)) throw new Error('Forbidden');
      await conn.execute("insert into organization_invitations (organization_id,id,token_digest,created_by,expires_at) values (?, ?, ?, ?, now() + interval '24 hours')", [organizationId, randomUUID(), digestOpaqueToken(token), actorId], 'run', tx);
    });
    return token;
  }

  async accept(actorId: string, token: string): Promise<void> {
    if (!uuid.test(actorId) || !tokenFormat.test(token)) throw new Error('Invalid invitation');
    const conn = this.orm.em.getConnection(), digest = digestOpaqueToken(token);
    await conn.transactional(async tx => {
      await conn.execute("select set_config('app.invitation_digest', ?, true)", [digest], 'all', tx);
      const found = await conn.execute<{ organization_id: string }[]>('select organization_id from organization_invitations where token_digest = ?', [digest], 'all', tx);
      if (!found.length) throw new Error('Invalid invitation');
      const org = found[0].organization_id;
      await conn.execute("select set_config('app.organization_id', ?, true)", [org], 'all', tx);
      const invitations = await conn.execute<{ id: string }[]>("select id from organization_invitations where organization_id = ? and token_digest = ? and consumed_at is null and expires_at > now() for update", [org, digest], 'all', tx);
      const users = await conn.execute<{ id: string }[]>('select id from identity_users where id = ? and email_verified_at is not null for share', [actorId], 'all', tx);
      if (!invitations.length || !users.length) throw new Error('Invalid invitation');
      const inserted = await conn.execute<{ user_id: string }[]>("insert into organization_memberships (organization_id,user_id,role,status) values (?, ?, 'member', 'active') on conflict do nothing returning user_id", [org, actorId], 'all', tx);
      if (!inserted.length) throw new Error('Invalid invitation');
      await conn.execute('update organization_invitations set consumed_at = now(), consumed_by = ? where organization_id = ? and id = ?', [actorId, org, invitations[0].id], 'run', tx);
    });
  }
}
