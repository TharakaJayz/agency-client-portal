/**
 * Password and token hashing (T13). Pure functions: no Nest, no database.
 * Requirements: docs/learning/tasks/T13-hashing-utils.md (local) and hashing.spec.ts.
 *
 * TODO(you): implement the three functions and remove the `_` prefixes.
 */

/** Hash a password with argon2id (19 MiB memory, 2 iterations, parallelism 1). */
export async function hashPassword(_plain: string): Promise<string> {
  throw new Error('Not implemented');
}

/** True when `plain` matches `hash`. Never throws: a malformed hash gives false. */
export async function verifyPassword(_hash: string, _plain: string): Promise<boolean> {
  throw new Error('Not implemented');
}

/** SHA-256 of a value as 64 lowercase hex characters. For tokens, never for passwords. */
export function sha256(_value: string): string {
  throw new Error('Not implemented');
}
