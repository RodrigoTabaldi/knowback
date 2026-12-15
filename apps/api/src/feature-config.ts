import { IdentityConfig } from './identity-runtime';

/** Enable only with explicitly supplied local or deployment configuration. */
export function identityConfig(env: NodeJS.ProcessEnv): IdentityConfig | null {
  if (env.IDENTITY_ENABLED !== 'true') return null;
  const databaseUrl = env.DATABASE_URL, webOrigin = env.WEB_ORIGIN;
  const poolMaxText = env.DATABASE_POOL_MAX ?? '10';
  const delivery = env.IDENTITY_DELIVERY_KEY_BASE64, rateLimit = env.IDENTITY_RATE_LIMIT_KEY_BASE64;
  if (!databaseUrl || !webOrigin || !delivery || !rateLimit || !/^[A-Za-z0-9+/]{43}=$/.test(delivery) || !/^[A-Za-z0-9+/]{43}=$/.test(rateLimit)) {
    throw new Error('Identity configuration is incomplete');
  }
  const deliveryKey = Buffer.from(delivery, 'base64'), rateLimitKey = Buffer.from(rateLimit, 'base64');
  if (deliveryKey.length !== 32 || rateLimitKey.length !== 32 || deliveryKey.equals(rateLimitKey)) throw new Error('Invalid identity keys');
  if (!/^[1-9][0-9]?$/.test(poolMaxText) || Number(poolMaxText) > 50) throw new Error('Invalid database pool size');
  return { databaseUrl, webOrigin, deliveryKey, rateLimitKey, secureCookie: new URL(webOrigin).protocol === 'https:', poolMax: Number(poolMaxText) };
}
