import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

/** Encrypted payloads require a managed 256-bit key shared only with the delivery worker. */
export class DeliveryCipher {
  constructor(private readonly key: Buffer) {
    if (key.length !== 32) throw new Error('Delivery key must be 32 bytes');
  }

  encrypt(plaintext: string): string {
    const nonce = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, nonce);
    const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    return Buffer.concat([nonce, cipher.getAuthTag(), ciphertext]).toString('base64url');
  }

  decrypt(encoded: string): string {
    const payload = Buffer.from(encoded, 'base64url');
    if (payload.length < 28) throw new Error('Invalid encrypted payload');
    const decipher = createDecipheriv('aes-256-gcm', this.key, payload.subarray(0, 12));
    decipher.setAuthTag(payload.subarray(12, 28));
    return Buffer.concat([decipher.update(payload.subarray(28)), decipher.final()]).toString('utf8');
  }
}
