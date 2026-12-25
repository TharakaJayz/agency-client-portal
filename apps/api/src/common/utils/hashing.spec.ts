import { hashPassword, sha256, verifyPassword } from './hashing.js';

describe('hashPassword', () => {
  it('returns an argon2id hash, not the password itself', async () => {
    const hash = await hashPassword('correct horse battery staple');

    expect(hash).not.toContain('correct horse battery staple');
    expect(hash.startsWith('$argon2id$')).toBe(true);
  });

  it('uses the OWASP cost settings: 19 MiB memory, 2 iterations, parallelism 1', async () => {
    const hash = await hashPassword('password123');

    // argon2 writes its settings into the hash, e.g. $argon2id$v=19$m=19456,t=2,p=1$salt$hash
    expect(hash).toContain('m=19456,t=2,p=1');
  });

  it('gives a different hash for the same password every time (random salt)', async () => {
    const first = await hashPassword('same-password');
    const second = await hashPassword('same-password');

    expect(first).not.toBe(second);
  });

  it('handles long and non-English passwords', async () => {
    const long = 'x'.repeat(128);
    const unicode = 'pässwörd-密码-🔐';

    await expect(verifyPassword(await hashPassword(long), long)).resolves.toBe(true);
    await expect(verifyPassword(await hashPassword(unicode), unicode)).resolves.toBe(true);
  });
});

describe('verifyPassword', () => {
  it('returns true for the right password', async () => {
    const hash = await hashPassword('s3cret-pass');

    await expect(verifyPassword(hash, 's3cret-pass')).resolves.toBe(true);
  });

  it('returns false for a wrong password', async () => {
    const hash = await hashPassword('s3cret-pass');

    await expect(verifyPassword(hash, 'S3cret-pass')).resolves.toBe(false);
    await expect(verifyPassword(hash, '')).resolves.toBe(false);
  });

  it('returns false (does not throw) for a malformed or empty hash', async () => {
    await expect(verifyPassword('not-a-hash', 'anything')).resolves.toBe(false);
    await expect(verifyPassword('', 'anything')).resolves.toBe(false);
  });
});

describe('sha256', () => {
  it('matches the known SHA-256 value of "abc"', () => {
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('always returns 64 lowercase hex characters', () => {
    for (const value of ['', 'a', 'a much longer value with spaces', '🔐']) {
      expect(sha256(value)).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('is deterministic: the same input gives the same output', () => {
    expect(sha256('token-123')).toBe(sha256('token-123'));
    expect(sha256('token-123')).not.toBe(sha256('token-124'));
  });
});
