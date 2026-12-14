import { MikroORM } from '@mikro-orm/postgresql';
import { IdentityRepository, IdentityUser } from '../application/session-service';

export class PostgresIdentityRepository implements IdentityRepository {
  constructor(private readonly orm: MikroORM) {}

  async findByEmail(email: string): Promise<IdentityUser | null> {
    const rows = await this.orm.em.getConnection().execute<{ id: string; password_hash: string | null; email_verified_at: Date | null }[]>(
      'select id, password_hash, email_verified_at from identity_users where lower(email) = ? limit 1', [email],
    );
    const user = rows[0];
    return user ? { id: user.id, passwordHash: user.password_hash, emailVerified: user.email_verified_at !== null } : null;
  }

  async createSession(input: { id: string; userId: string; tokenDigest: string; expiresAt: Date }): Promise<void> {
    await this.orm.em.getConnection().execute(
      'insert into identity_sessions (id, user_id, token_digest, expires_at) values (?, ?, ?, ?)',
      [input.id, input.userId, input.tokenDigest, input.expiresAt],
    );
  }

  async consumeEmailVerification(tokenDigest: string): Promise<boolean> {
    const rows = await this.orm.em.getConnection().execute<{ id: string }[]>(
      "with consumed as (update identity_challenges set consumed_at = now() where token_digest = ? and purpose = 'verify_email' and consumed_at is null and expires_at > now() returning user_id) update identity_users set email_verified_at = coalesce(email_verified_at, now()), updated_at = now() where id in (select user_id from consumed) returning id", [tokenDigest],
    );
    return rows.length === 1;
  }

  async findActiveSession(tokenDigest: string): Promise<{ userId: string } | null> {
    const rows = await this.orm.em.getConnection().execute<{ user_id: string }[]>(
      'select s.user_id from identity_sessions s join identity_users u on u.id = s.user_id where s.token_digest = ? and s.revoked_at is null and s.expires_at > now() and u.email_verified_at is not null limit 1', [tokenDigest],
    );
    return rows[0] ? { userId: rows[0].user_id } : null;
  }

  async revokeSession(tokenDigest: string): Promise<void> {
    await this.orm.em.getConnection().execute(
      'update identity_sessions set revoked_at = now() where token_digest = ? and revoked_at is null', [tokenDigest],
    );
  }

  async revokeAllSessions(userId: string): Promise<void> {
    await this.orm.em.getConnection().execute(
      'update identity_sessions set revoked_at = now() where user_id = ? and revoked_at is null', [userId],
    );
  }
}
