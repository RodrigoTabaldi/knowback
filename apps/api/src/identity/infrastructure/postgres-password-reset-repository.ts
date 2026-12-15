import { randomUUID } from 'node:crypto';
import { MikroORM } from '@mikro-orm/postgresql';
import { PasswordResetRepository } from '../application/password-reset-service';
import { DeliveryCipher } from './delivery-cipher';

export class PostgresPasswordResetRepository implements PasswordResetRepository {
  constructor(private readonly orm: MikroORM, private readonly cipher: DeliveryCipher) {}

  async createResetChallenge(input: Parameters<PasswordResetRepository['createResetChallenge']>[0]): Promise<boolean> {
    const conn = this.orm.em.getConnection();
    return conn.transactional(async tx => {
      const users = await conn.execute<{ id: string }[]>(
        'select id from identity_users where lower(email) = ? and email_verified_at is not null limit 1',
        [input.email],
        'all',
        tx,
      );
      if (!users.length) return false;
      const payload = this.cipher.encrypt(JSON.stringify({ email: input.email, token: input.token }));
      await conn.execute(
        "insert into identity_challenges (id, user_id, purpose, token_digest, expires_at) values (?, ?, 'reset_password', ?, ?)",
        [input.challengeId, users[0].id, input.tokenDigest, input.expiresAt],
        'run',
        tx,
      );
      await conn.execute(
        "insert into identity_delivery_outbox (id, kind, encrypted_payload) values (?, 'reset_password', ?)",
        [randomUUID(), payload],
        'run',
        tx,
      );
      return true;
    });
  }

  async consumeResetAndSetPassword(tokenDigest: string, passwordHash: string): Promise<boolean> {
    const conn = this.orm.em.getConnection();
    return conn.transactional(async tx => {
      const consumed = await conn.execute<{ user_id: string }[]>(
        "update identity_challenges set consumed_at = now() where token_digest = ? and purpose = 'reset_password' and consumed_at is null and expires_at > now() returning user_id",
        [tokenDigest],
        'all',
        tx,
      );
      if (consumed.length !== 1) return false;
      const userId = consumed[0].user_id;
      await conn.execute('update identity_users set password_hash = ?, updated_at = now() where id = ?', [passwordHash, userId], 'run', tx);
      await conn.execute('update identity_sessions set revoked_at = now() where user_id = ? and revoked_at is null', [userId], 'run', tx);
      return true;
    });
  }
}
