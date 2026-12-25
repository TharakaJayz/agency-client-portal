import { generateToken, safeEqual } from './tokens.js';

describe('generateToken', () => {
  it('returns 43 URL-safe characters (32 random bytes in base64url, no padding)', () => {
    const token = generateToken();

    expect(token).toHaveLength(43);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('never repeats: 1,000 calls give 1,000 different tokens', () => {
    const tokens = new Set(Array.from({ length: 1000 }, () => generateToken()));

    expect(tokens.size).toBe(1000);
  });
});

describe('safeEqual', () => {
  it('returns true for equal strings', () => {
    expect(safeEqual('abc123', 'abc123')).toBe(true);
    expect(safeEqual('', '')).toBe(true);
  });

  it('returns false for different strings of the same length', () => {
    expect(safeEqual('abc123', 'abc124')).toBe(false);
    expect(safeEqual('abc123', 'ABC123')).toBe(false);
  });

  it('returns false (does not throw) for strings of different lengths', () => {
    expect(() => safeEqual('short', 'a much longer string')).not.toThrow();
    expect(safeEqual('short', 'a much longer string')).toBe(false);
    expect(safeEqual('abc', '')).toBe(false);
  });

  it('compares characters, not just bytes (multi-byte text)', () => {
    expect(safeEqual('pässwörd', 'pässwörd')).toBe(true);
    expect(safeEqual('pässwörd', 'passwörd')).toBe(false);
  });
});
