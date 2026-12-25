import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';

import { verifyPassword, sha256 } from '../src/common/utils/hashing.js';
import { generateToken } from '../src/common/utils/tokens.js';
import { MailSender } from '../src/infra/mail/mail-sender.js';
import type { MailMessage } from '../src/infra/mail/mail-sender.js';

import { makeUser } from './factories/index.js';
import { createTestApp } from './helpers/app.js';
import type { TestApp } from './helpers/app.js';
import { truncateAll } from './helpers/db.js';

// Keeps the real function, but lets one test choose the token it returns
vi.mock('../src/common/utils/tokens.js', { spy: true });

const HOUR_MS = 60 * 60 * 1000;

const body = {
  name: 'Maya Perera',
  email: 'maya@example.com',
  password: 'correct horse battery',
  agencyName: 'Bright Studio',
};

describe('POST /api/auth/signup (e2e)', () => {
  let testApp: TestApp;
  let sent: MailMessage[];

  const signup = (overrides: Record<string, unknown> = {}) =>
    request(testApp.app.getHttpServer())
      .post('/api/auth/signup')
      .send({ ...body, ...overrides });

  const countRows = async () => ({
    users: await testApp.prisma.user.count(),
    agencies: await testApp.prisma.agency.count(),
    memberships: await testApp.prisma.membership.count(),
    tokens: await testApp.prisma.authToken.count(),
  });

  beforeAll(async () => {
    // The rate limit has its own test below
    testApp = await createTestApp((builder) =>
      builder.overrideGuard(ThrottlerGuard).useValue({ canActivate: () => true }),
    );
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await truncateAll(testApp.prisma);
    sent = [];
    vi.spyOn(testApp.app.get(MailSender), 'send').mockImplementation((message) => {
      sent.push(message);
      return Promise.resolve();
    });
  });

  describe('a valid sign-up', () => {
    it('returns 201 with only the email', async () => {
      const res = await signup().expect(201);

      expect(res.body).toEqual({ email: 'maya@example.com' });
      expect(res.headers['set-cookie']).toBeUndefined();
    });

    it('creates an unverified user who owns a new Free agency', async () => {
      await signup().expect(201);

      const user = await testApp.prisma.user.findUniqueOrThrow({
        where: { email: body.email },
        include: { membership: { include: { agency: true } } },
      });
      expect(user.name).toBe('Maya Perera');
      expect(user.emailVerifiedAt).toBeNull();
      expect(user.membership?.role).toBe('OWNER');
      expect(user.membership?.agency).toMatchObject({ name: 'Bright Studio', plan: 'FREE' });
      expect(await countRows()).toEqual({ users: 1, agencies: 1, memberships: 1, tokens: 1 });
    });

    it('stores the password as an argon2id hash, spaces included', async () => {
      await signup({ password: ' spaces matter ' }).expect(201);

      const user = await testApp.prisma.user.findUniqueOrThrow({ where: { email: body.email } });
      expect(user.passwordHash).toMatch(/^\$argon2id\$/);
      expect(await verifyPassword(user.passwordHash, ' spaces matter ')).toBe(true);
    });

    it('emails a verify link and stores only the hash of its token, valid for 24 hours', async () => {
      const before = Date.now();
      await signup().expect(201);

      expect(sent).toHaveLength(1);
      expect(sent[0]).toMatchObject({ to: body.email, subject: 'Verify your email address' });
      expect(sent[0]?.text).toContain('Hi Maya Perera');
      const token = /\/verify-email\?token=([\w-]+)/.exec(sent[0]?.text ?? '')?.[1] ?? '';
      expect(token).toHaveLength(43);

      const stored = await testApp.prisma.authToken.findFirstOrThrow();
      expect(stored).toMatchObject({
        type: 'EMAIL_VERIFY',
        tokenHash: sha256(token),
        usedAt: null,
      });
      const lifetime = stored.expiresAt.getTime() - before;
      expect(lifetime).toBeGreaterThan(24 * HOUR_MS - 5_000);
      expect(lifetime).toBeLessThan(24 * HOUR_MS + 30_000);
    });

    it('sends the email only after everything is saved', async () => {
      let usersWhenSent = -1;
      vi.spyOn(testApp.app.get(MailSender), 'send').mockImplementation(async () => {
        usersWhenSent = await testApp.prisma.user.count();
      });

      await signup().expect(201);

      expect(usersWhenSent).toBe(1);
    });

    it('still succeeds when the email cannot be sent', async () => {
      vi.spyOn(testApp.app.get(MailSender), 'send').mockRejectedValue(new Error('SMTP down'));

      await signup().expect(201);

      expect(await testApp.prisma.user.count()).toBe(1);
    });
  });

  describe('an email that is already used', () => {
    it.each(['maya@example.com', 'MAYA@Example.com'])(
      'returns 409 EMAIL_TAKEN for %s and saves nothing',
      async (email) => {
        await makeUser(testApp.prisma, { email: 'maya@example.com' });

        const res = await signup({ email }).expect(409);

        expect(res.body).toMatchObject({ statusCode: 409, code: 'EMAIL_TAKEN' });
        expect(await countRows()).toEqual({ users: 1, agencies: 0, memberships: 0, tokens: 0 });
        expect(sent).toHaveLength(0);
      },
    );

    it('lets only one of two simultaneous sign-ups win', async () => {
      const results = await Promise.all([signup(), signup()]);

      expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
      expect(await countRows()).toEqual({ users: 1, agencies: 1, memberships: 1, tokens: 1 });
      expect(sent).toHaveLength(1);
    });
  });

  it('saves nothing when one of the writes fails', async () => {
    // Force the token write to fail by reusing a token that is already stored
    const user = await makeUser(testApp.prisma);
    await testApp.prisma.authToken.create({
      data: {
        userId: user.id,
        type: 'EMAIL_VERIFY',
        tokenHash: sha256('already-stored'),
        expiresAt: new Date(),
      },
    });
    vi.mocked(generateToken).mockReturnValueOnce('already-stored');

    const res = await signup();

    // A 409 here must not claim the email is taken: it isn't
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect((res.body as { code: string }).code).not.toBe('EMAIL_TAKEN');
    expect(await countRows()).toEqual({ users: 1, agencies: 0, memberships: 0, tokens: 1 });
    expect(sent).toHaveLength(0);
  });

  it.each([
    ['an invalid email', { email: 'not-an-email' }, 'email'],
    ['a password under 8 characters', { password: '1234567' }, 'password'],
    ['a password over 128 characters', { password: 'x'.repeat(129) }, 'password'],
    ['a missing name', { name: undefined }, 'name'],
    ['a name of only spaces', { name: '   ' }, 'name'],
    ['a name over 100 characters', { name: 'x'.repeat(101) }, 'name'],
    ['an empty agency name', { agencyName: '' }, 'agencyName'],
    ['an unknown field', { role: 'OWNER' }, 'role'],
  ])('returns 422 for %s', async (_case, overrides, field) => {
    const res = await signup(overrides).expect(422);

    expect(res.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    expect((res.body as { details: object }).details).toHaveProperty(field);
    expect(await testApp.prisma.user.count()).toBe(0);
  });
});

describe('POST /api/auth/signup rate limit (e2e)', () => {
  it('returns 429 RATE_LIMITED after 20 requests in an hour', async () => {
    const { app } = await createTestApp();
    const attempt = () => request(app.getHttpServer()).post('/api/auth/signup').send({});

    for (let i = 0; i < 20; i++) await attempt().expect(422);
    const res = await attempt().expect(429);

    expect(res.body).toMatchObject({ statusCode: 429, code: 'RATE_LIMITED' });
    await app.close();
  });
});
