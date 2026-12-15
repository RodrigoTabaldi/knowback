import { randomUUID } from 'node:crypto';
import { createOpaqueToken, digestOpaqueToken } from '../domain/opaque-token';
import { isValidPassword } from '../domain/password-policy';
import { hashPassword } from '../infrastructure/password-hasher';

const tokenPattern = /^[A-Za-z0-9_-]{43}$/;

export interface PasswordResetRepository {
  createResetChallenge(input: {
    challengeId: string;
    email: string;
    token: string;
    tokenDigest: string;
    expiresAt: Date;
  }): Promise<boolean>;
  consumeResetAndSetPassword(tokenDigest: string, passwordHash: string): Promise<boolean>;
}

export class PasswordResetService {
  constructor(private readonly repository: PasswordResetRepository) {}

  async requestReset(rawEmail: string): Promise<void> {
    const email = rawEmail.trim().toLowerCase();
    if (!email || email.length > 254 || !email.includes('@')) return;
    const token = createOpaqueToken();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await this.repository.createResetChallenge({
      challengeId: randomUUID(),
      email,
      token,
      tokenDigest: digestOpaqueToken(token),
      expiresAt,
    });
  }

  async confirmReset(rawToken: string, newPassword: string, confirmPassword: string): Promise<boolean> {
    if (!tokenPattern.test(rawToken) || newPassword !== confirmPassword || !isValidPassword(newPassword)) {
      throw new Error('Invalid password reset');
    }
    const passwordHash = await hashPassword(newPassword);
    return this.repository.consumeResetAndSetPassword(digestOpaqueToken(rawToken), passwordHash);
  }
}
