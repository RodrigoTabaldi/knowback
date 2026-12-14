import { createHash, randomBytes } from 'node:crypto';

/** Generate a secret for a session or single-use challenge. Store only its digest. */
export function createOpaqueToken(): string {
  return randomBytes(32).toString('base64url');
}

export function digestOpaqueToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}
