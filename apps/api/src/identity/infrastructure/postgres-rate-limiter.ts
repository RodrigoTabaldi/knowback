import { createHmac } from 'node:crypto';
import { MikroORM } from '@mikro-orm/postgresql';

/** Shared database-backed fixed-window limit. Key is HMACed to avoid retaining raw identifiers. */
export class PostgresRateLimiter {
  constructor(private readonly orm: MikroORM, private readonly secret: Buffer) {
    if (secret.length < 32) throw new Error('Rate limit key must be at least 32 bytes');
  }

  async allow(scope: string, identifier: string, limit: number, windowSeconds: number): Promise<boolean> {
    if (!scope || !identifier || !Number.isSafeInteger(limit) || limit < 1 ||
        !Number.isSafeInteger(windowSeconds) || windowSeconds < 1 || windowSeconds > 86400) throw new Error('Invalid rate limit');
    const digest = createHmac('sha256', this.secret).update(scope).update('\0').update(identifier).digest('hex');
    const rows = await this.orm.em.getConnection().execute<{ attempts: number }[]>(
      `insert into identity_rate_limits (key_digest, attempts, expires_at) values (?, 1, now() + (? * interval '1 second'))
       on conflict (key_digest) do update set
         attempts = case when identity_rate_limits.expires_at <= now() then 1 else identity_rate_limits.attempts + 1 end,
         expires_at = case when identity_rate_limits.expires_at <= now() then excluded.expires_at else identity_rate_limits.expires_at end
       returning attempts`, [digest, windowSeconds],
    );
    return rows[0].attempts <= limit;
  }
}
