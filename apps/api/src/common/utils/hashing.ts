/**
 * Password and token hashing (T13). Pure functions: no Nest, no database.
 * Requirements: docs/learning/tasks/T13-hashing-utils.md (local) and hashing.spec.ts.
 */
import { createHash } from 'node:crypto';

import { hash, verify } from '@node-rs/argon2';

// The library's default algorithm is argon2id. `Algorithm` is a const enum, which isolatedModules
// cannot import, so we rely on the default; hashing.spec.ts fails if it ever stops being argon2id.
const ARGON2_OPTIONS = {
  memoryCost: 19456, // KiB = 19 MiB
  timeCost: 2,
  parallelism: 1,
};

/** Hash a password with argon2id (19 MiB memory, 2 iterations, parallelism 1). */
export async function hashPassword(plain: string): Promise<string> {
  return hash(plain, ARGON2_OPTIONS);
}

/** True when `plain` matches `hash`. Never throws: a malformed hash gives false. */
export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await verify(hash, plain);
  } catch {
    return false;
  }
}

/** SHA-256 of a value as 64 lowercase hex characters. For tokens, never for passwords. */
export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
