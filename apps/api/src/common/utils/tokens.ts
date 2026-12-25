/**
 * Random tokens and safe comparison (T13). Pure functions: no Nest, no database.
 * Requirements: docs/learning/tasks/T13-hashing-utils.md (local) and tokens.spec.ts.
 */
import { randomBytes, timingSafeEqual } from 'node:crypto';

/** A new random 256-bit token, encoded as URL-safe base64 (43 characters, no padding). */
export function generateToken(): string {
  return randomBytes(32).toString('base64url');
}

/** Constant-time string comparison. False (never a throw) when the lengths differ. */
export function safeEqual(a: string, b: string): boolean {
  // 1. timingSafeEqual works on bytes, so turn both strings into UTF-8 bytes
  const bufferA = Buffer.from(a, 'utf8');
  const bufferB = Buffer.from(b, 'utf8');

  // 2. Different byte lengths can't be equal, and timingSafeEqual would throw on them
  if (bufferA.length !== bufferB.length) {
    return false;
  }

  // 3. Compare every byte, always taking the same time
  return timingSafeEqual(bufferA, bufferB);
}
