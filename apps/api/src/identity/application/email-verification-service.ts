import { digestOpaqueToken } from '../domain/opaque-token';

export interface ChallengeRepository {
  /** Atomically consume a live verification challenge and verify its user. */
  consumeEmailVerification(tokenDigest: string): Promise<boolean>;
}

export class EmailVerificationService {
  constructor(private readonly repository: ChallengeRepository) {}

  async verify(token: string): Promise<boolean> {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return false;
    return this.repository.consumeEmailVerification(digestOpaqueToken(token));
  }
}
