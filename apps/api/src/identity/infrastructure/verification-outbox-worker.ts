import { MikroORM } from '@mikro-orm/postgresql';
import { DeliveryCipher } from './delivery-cipher';

export interface VerificationMailer { sendVerification(email: string, verificationUrl: string): Promise<void> }

/** At-least-once delivery: a crash after SMTP acceptance can send a duplicate message. */
export class VerificationOutboxWorker {
  private readonly baseUrl: URL;
  constructor(private readonly orm: MikroORM, private readonly cipher: DeliveryCipher, private readonly mailer: VerificationMailer, webOrigin: string) {
    this.baseUrl = new URL(webOrigin);
    if (this.baseUrl.username || this.baseUrl.password || this.baseUrl.pathname !== '/' || this.baseUrl.search || this.baseUrl.hash ||
        (this.baseUrl.protocol !== 'https:' && !(this.baseUrl.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(this.baseUrl.hostname)))) {
      throw new Error('Invalid web origin');
    }
  }

  async processOne(): Promise<'empty' | 'sent' | 'retry'> {
    const connection = this.orm.em.getConnection();
    // Claim in a short transaction so SMTP network I/O never holds a DB connection or row lock.
    const row = await connection.transactional(async tx => {
      const rows = await connection.execute<{ id: string; kind: string; encrypted_payload: string }[]>(
        `select id, kind, encrypted_payload
         from identity_delivery_outbox
         where sent_at is null
           and next_attempt_at <= now()
           and (locked_until is null or locked_until <= now())
           and attempts < 10
         order by created_at
         for update skip locked
         limit 1`,
        [],
        'all',
        tx,
      );
      const claimed = rows[0];
      if (!claimed) return null;
      await connection.execute(
        "update identity_delivery_outbox set locked_until = now() + interval '5 minutes' where id = ?",
        [claimed.id],
        'run',
        tx,
      );
      return claimed;
    });
    if (!row) return 'empty';
    try {
      const payload: unknown = JSON.parse(this.cipher.decrypt(row.encrypted_payload));
      if (!payload || typeof payload !== 'object' || !('email' in payload) || !('token' in payload) ||
          typeof payload.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email) ||
          typeof payload.token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(payload.token)) throw new Error('Invalid delivery payload');
      const link = new URL(row.kind === 'reset_password' ? '/recuperar-senha' : '/verify-email', this.baseUrl);
      link.searchParams.set('token', payload.token);
      await this.mailer.sendVerification(payload.email, link.href);
      await connection.execute(
        "update identity_delivery_outbox set sent_at = now(), encrypted_payload = '', locked_until = null where id = ?",
        [row.id],
      );
      return 'sent';
    } catch {
      await connection.execute(
        "update identity_delivery_outbox set attempts = attempts + 1, locked_until = null, next_attempt_at = now() + (least(3600, power(2, least(attempts, 10)) + random() * 5) * interval '1 second') where id = ?",
        [row.id],
      );
      return 'retry';
    }
  }
}
