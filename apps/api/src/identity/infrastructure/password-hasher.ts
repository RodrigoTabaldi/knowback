import { argon2id, hash, verify } from 'argon2';
import { isValidPassword } from '../domain/password-policy';

/** Argon2id hashes carry their own salt and parameters. */
export async function hashPassword(password: string): Promise<string> {
  if (!isValidPassword(password)) throw new Error('Invalid password length');
  return hash(password, { type: argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
}

export async function verifyPassword(encoded: string, password: string): Promise<boolean> {
  if (!encoded.startsWith('$argon2id$') || Buffer.byteLength(password, 'utf8') > 512) return false;
  try { return await verify(encoded, password); } catch { return false; }
}
