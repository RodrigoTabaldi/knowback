/** Validate the local password length without silently truncating input. */
export function isValidPassword(password: string): boolean {
  const length = Array.from(password).length;
  return length >= 12 && length <= 128 && Buffer.byteLength(password, 'utf8') <= 512;
}
