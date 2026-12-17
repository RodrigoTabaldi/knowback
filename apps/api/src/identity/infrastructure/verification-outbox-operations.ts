import { MikroORM } from '@mikro-orm/postgresql';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Operational access requires a trusted database operator, never an end-user session. */
export class VerificationOutboxOperations {
  constructor(private readonly orm: MikroORM) {}

  async status(): Promise<{ pending: number; exhausted: number; sent: number }> {
    const rows = await this.orm.em.getConnection().execute<{ pending: number; exhausted: number; sent: number }[]>(
      `select count(*) filter (where sent_at is null and attempts < 10)::int as pending,
              count(*) filter (where sent_at is null and attempts >= 10)::int as exhausted,
              count(*) filter (where sent_at is not null)::int as sent
       from identity_delivery_outbox`,
    );
    return rows[0];
  }

  async exhausted(): Promise<readonly { id: string; attempts: number; created_at: Date }[]> {
    return this.orm.em.getConnection().execute<{ id: string; attempts: number; created_at: Date }[]>(
      'select id, attempts, created_at from identity_delivery_outbox where sent_at is null and attempts >= 10 order by created_at, id limit 100',
    );
  }

  async retry(id: string): Promise<boolean> {
    if (!uuid.test(id)) throw new Error('Invalid outbox ID');
    // Challenges expire after 24 hours; reserve a conservative margin for processing.
    const rows = await this.orm.em.getConnection().execute<{ id: string }[]>(
      "update identity_delivery_outbox set attempts = 0, next_attempt_at = now(), locked_until = null where id = ? and sent_at is null and attempts >= 10 and created_at > now() - interval '23 hours' returning id",
      [id],
    );
    return rows.length === 1;
  }
}
