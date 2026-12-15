import { randomUUID } from 'node:crypto';
import { MikroORM } from '@mikro-orm/postgresql';
import { RegistrationRepository } from '../application/registration-service';
import { DeliveryCipher } from './delivery-cipher';

export class PostgresRegistrationRepository implements RegistrationRepository {
  constructor(private readonly orm: MikroORM, private readonly cipher: DeliveryCipher) {}

  async createUserWithVerification(input: Parameters<RegistrationRepository['createUserWithVerification']>[0]): Promise<boolean> {
    const payload = this.cipher.encrypt(JSON.stringify({ email: input.email, token: input.token }));
    const connection = this.orm.em.getConnection();
    return connection.transactional(async tx => {
      const rows = await connection.execute<{ id: string }[]>(
        'insert into identity_users (id, email, full_name, password_hash, email_verified_at, terms_accepted_at, privacy_accepted_at) values (?, ?, ?, ?, ?, ?, ?) on conflict (lower(email)) do nothing returning id',
        [input.userId, input.email, input.fullName, input.passwordHash, input.acceptedAt, input.acceptedAt, input.acceptedAt], 'all', tx,
      );
      if (rows.length === 0) return false;
      await connection.execute(
        "insert into identity_challenges (id, user_id, purpose, token_digest, expires_at) values (?, ?, 'verify_email', ?, ?)",
        [input.challengeId, input.userId, input.tokenDigest, input.expiresAt], 'run', tx,
      );
      await connection.execute(
        "insert into identity_delivery_outbox (id, kind, encrypted_payload) values (?, 'verify_email', ?)",
        [randomUUID(), payload], 'run', tx,
      );
      return true;
    });
  }
}
