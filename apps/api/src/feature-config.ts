import { IdentityConfig } from './identity-runtime';

/** Enable only with explicitly supplied local or deployment configuration. */
export function identityConfig(env: NodeJS.ProcessEnv): IdentityConfig | null {
  if (env.IDENTITY_ENABLED !== 'true') return null;
  const databaseUrl = env.DATABASE_URL, webOrigin = env.WEB_ORIGIN;
  const rawReadUrl = env.DATABASE_READ_URL?.trim() || undefined;
  const databaseReadUrl = rawReadUrl && rawReadUrl !== databaseUrl ? rawReadUrl : undefined;
  const poolMaxText = env.DATABASE_POOL_MAX ?? '10';
  const readPoolMaxText = env.DATABASE_READ_POOL_MAX ?? poolMaxText;
  const delivery = env.IDENTITY_DELIVERY_KEY_BASE64, rateLimit = env.IDENTITY_RATE_LIMIT_KEY_BASE64;
  if (!databaseUrl || !webOrigin || !delivery || !rateLimit || !/^[A-Za-z0-9+/]{43}=$/.test(delivery) || !/^[A-Za-z0-9+/]{43}=$/.test(rateLimit)) {
    throw new Error('Identity configuration is incomplete');
  }
  const deliveryKey = Buffer.from(delivery, 'base64'), rateLimitKey = Buffer.from(rateLimit, 'base64');
  if (deliveryKey.length !== 32 || rateLimitKey.length !== 32 || deliveryKey.equals(rateLimitKey)) throw new Error('Invalid identity keys');
  if (!/^[1-9][0-9]?$/.test(poolMaxText) || Number(poolMaxText) > 50) throw new Error('Invalid database pool size');
  if (!/^[1-9][0-9]?$/.test(readPoolMaxText) || Number(readPoolMaxText) > 50) throw new Error('Invalid database pool size');
  return {
    databaseUrl,
    databaseReadUrl,
    webOrigin,
    deliveryKey,
    rateLimitKey,
    secureCookie: new URL(webOrigin).protocol === 'https:',
    poolMax: Number(poolMaxText),
    readPoolMax: Number(readPoolMaxText),
  };
}

function isPrivateLanIpv4(hostname: string): boolean {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(hostname);
  if (!match) return false;
  const parts = match.slice(1).map(Number);
  if (parts.some(n => n > 255)) return false;
  const [a, b] = parts;
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

/** Strict origin check, allowing loopback and private LAN HTTP parity on the same port only when WEB_ORIGIN is local HTTP. */
export function isAllowedOrigin(header: string | string[] | undefined, webOrigin: string): boolean {
  if (typeof header !== 'string' || !header) return false;
  if (header === webOrigin) return true;
  try {
    const configured = new URL(webOrigin);
    if (configured.protocol !== 'http:' || (configured.hostname !== 'localhost' && configured.hostname !== '127.0.0.1')) {
      return false;
    }
    const candidate = new URL(header);
    const alternateHost = configured.hostname === 'localhost' ? '127.0.0.1' : 'localhost';
    const hostAllowed = candidate.hostname === alternateHost || isPrivateLanIpv4(candidate.hostname);
    return candidate.origin === header &&
      candidate.protocol === 'http:' &&
      hostAllowed &&
      candidate.port === configured.port;
  } catch {
    return false;
  }
}

/**
 * Parses TRUST_PROXY safely for Fastify:
 * - 'true' -> true
 * - positive integer (e.g. '1' for single LB hop) -> number
 * - comma-separated IPs/CIDRs -> string
 * - unset or 'false' -> false
 */
export function parseTrustProxy(raw: string | undefined): boolean | string | ((address: string, hop: number) => boolean) {
  const value = raw?.trim();
  if (!value || value === 'false') return false;
  if (value === 'true') return true;
  if (/^[1-9][0-9]?$/.test(value)) {
    const maxHops = Number(value);
    return (_address: string, hop: number) => hop <= maxHops;
  }
  return value;
}
