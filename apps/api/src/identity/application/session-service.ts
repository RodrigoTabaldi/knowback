import { randomUUID } from 'node:crypto';
import { createOpaqueToken, digestOpaqueToken } from '../domain/opaque-token';
import { verifyPassword } from '../infrastructure/password-hasher';

export interface IdentityUser {
  readonly id: string;
  readonly passwordHash: string | null;
  readonly emailVerified: boolean;
}

/** Implementations must use atomic writes and enforce uniqueness in the database. */
export interface IdentityRepository {
  findByEmail(email: string): Promise<IdentityUser | null>;
  createSession(input: { id: string; userId: string; tokenDigest: string; expiresAt: Date }): Promise<void>;
  findActiveSession(tokenDigest: string): Promise<{ userId: string } | null>;
  revokeSession(tokenDigest: string): Promise<void>;
  revokeAllSessions(userId: string): Promise<void>;
}

export interface SessionResult { readonly token: string; readonly expiresAt: Date }

/** Callers must enforce distributed rate limiting and set secure cookie attributes. */
export class SessionService {
  constructor(
    private readonly repository: IdentityRepository,
    private readonly dummyPasswordHash: string,
    private readonly sessionLifetimeMs: number,
  ) {
    if (!dummyPasswordHash.startsWith('$argon2id$') || !Number.isSafeInteger(sessionLifetimeMs) || sessionLifetimeMs <= 0) {
      throw new Error('Invalid session configuration');
    }
  }

  async login(email: string, password: string, now = new Date()): Promise<SessionResult | null> {
    const user = await this.repository.findByEmail(email.trim().toLowerCase());
    const valid = await verifyPassword(user?.passwordHash ?? this.dummyPasswordHash, password);
    if (!user || !user.passwordHash || !valid || !user.emailVerified || !Number.isFinite(now.getTime())) return null;
    const expiresAt = new Date(now.getTime() + this.sessionLifetimeMs);
    if (!Number.isFinite(expiresAt.getTime())) return null;
    const token = createOpaqueToken();
    await this.repository.createSession({ id: randomUUID(), userId: user.id, tokenDigest: digestOpaqueToken(token), expiresAt });
    return { token, expiresAt };
  }

  async authenticate(token: string): Promise<{ userId: string } | null> {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
    return this.repository.findActiveSession(digestOpaqueToken(token));
  }

  async logout(token: string): Promise<void> {
    if (/^[A-Za-z0-9_-]{43}$/.test(token)) await this.repository.revokeSession(digestOpaqueToken(token));
  }

  async logoutAll(userId: string): Promise<void> {
    if (!userId) throw new Error('Authenticated user required');
    await this.repository.revokeAllSessions(userId);
  }
}
