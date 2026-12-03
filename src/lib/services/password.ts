import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";

const SCRYPT_KEY_LENGTH = 64;

/** Hashes a plain password using scrypt and a per-password 16-byte salt. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, SCRYPT_KEY_LENGTH).toString("hex");
  return `${salt}:${derived}`;
}

/** Verifies a plain password against a `salt:hash` record in constant time. */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const original = Buffer.from(originalHex, "hex");
    const derived = scryptSync(password, salt, original.length);
    return (
      original.length === derived.length && timingSafeEqual(original, derived)
    );
  } catch {
    return false;
  }
}

/** Computes a SHA-256 hex digest for single-use reset tokens. */
export function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}
