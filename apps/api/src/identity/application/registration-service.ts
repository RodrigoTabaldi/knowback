import { randomUUID } from 'node:crypto';
import { createOpaqueToken, digestOpaqueToken } from '../domain/opaque-token';
import { hashPassword } from '../infrastructure/password-hasher';

export interface RegistrationInput {
  readonly fullName: string;
  readonly email: string;
  readonly password: string;
  readonly confirmPassword: string;
  readonly acceptTerms: boolean;
  readonly acceptPrivacy: boolean;
}

export interface RegistrationRepository {
  /** Atomically creates user, verification challenge, and secure delivery job; returns false for an existing email. */
  createUserWithVerification(input: {
    userId: string; challengeId: string; email: string; fullName: string;
    passwordHash: string; tokenDigest: string; token: string; expiresAt: Date; acceptedAt: Date;
  }): Promise<boolean>;
}

/** Always return the same result for a valid submission, including existing accounts. */
export class RegistrationService {
  constructor(private readonly repository: RegistrationRepository) {}

  async register(input: RegistrationInput, now = new Date()): Promise<void> {
    const email = input.email.trim().toLowerCase();
    const fullName = input.fullName.trim();
    if (!fullName || fullName.length > 200 || email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !input.acceptTerms || !input.acceptPrivacy || input.password !== input.confirmPassword ||
        !Number.isFinite(now.getTime())) throw new Error('Invalid registration');
    const passwordHash = await hashPassword(input.password);
    const token = createOpaqueToken();
    await this.repository.createUserWithVerification({
      userId: randomUUID(), challengeId: randomUUID(), email, fullName, passwordHash,
      tokenDigest: digestOpaqueToken(token), token, expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000), acceptedAt: now,
    });
  }
}
