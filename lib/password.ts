import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/**
 * Hash password sederhana berbasis scrypt.
 * Format penyimpanan: salt:hash
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedPassword: string): boolean {
  if (!storedPassword) return false;

  // Kompatibilitas untuk data lama yang masih plaintext.
  if (!storedPassword.includes(':')) {
    return storedPassword === password;
  }

  const [salt, storedHash] = storedPassword.split(':');
  if (!salt || !storedHash) return false;

  const computedHash = scryptSync(password, salt, 64).toString('hex');
  if (storedHash.length !== computedHash.length) return false;

  return timingSafeEqual(
    Buffer.from(storedHash, 'hex'),
    Buffer.from(computedHash, 'hex')
  );
}
