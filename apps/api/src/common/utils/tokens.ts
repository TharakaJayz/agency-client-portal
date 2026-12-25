/**
 * Random tokens and safe comparison (T13). Pure functions: no Nest, no database.
 * Requirements: docs/learning/tasks/T13-hashing-utils.md (local) and tokens.spec.ts.
 *
 * TODO(you): implement both functions and remove the `_` prefixes.
 */

/** A new random 256-bit token, encoded as URL-safe base64 (43 characters, no padding). */
export function generateToken(): string {
  throw new Error('Not implemented');
}

/** Constant-time string comparison. False (never a throw) when the lengths differ. */
export function safeEqual(_a: string, _b: string): boolean {
  throw new Error('Not implemented');
}
