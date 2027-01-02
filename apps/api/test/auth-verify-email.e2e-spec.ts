import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';

import { sha256 } from '../src/common/utils/hashing.js';
import { generateToken } from '../src/common/utils/tokens.js';
import type { Prisma } from '../src/generated/prisma/client.js';
import { MailSender } from '../src/infra/mail/mail-sender.js';
import type { MailMessage } from '../src/infra/mail/mail-sender.js';

import { makeUser } from './factories/index.js';
import { createTestApp } from './helpers/app.js';
import type { TestApp } from './helpers/app.js';
import { truncateAll } from './helpers/db.js';

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const EMAIL = 'maya@example.com';

const ago = (ms: number) => new Date(Date.now() - ms);
const fromNow = (ms: number) => new Date(Date.now() + ms);

describe('email verification (e2e)', () => {
  let testApp: TestApp;
  let sent: MailMessage[];

  const post = (path: string, body: object) =>
    request(testApp.app.getHttpServer()).post(`/api/auth/${path}`).send(body);
  const verify = (token: string) => post('verify-email', { token });
  const resend = (email: string) => post('resend-verification', { email });

  const tenAtOnce = async <T>(send: () => PromiseLike<T>): Promise<T[]> => {
    // Open the database connections first, or the requests would queue instead of overlapping
    await Promise.all(Array.from({ length: 10 }, () => testApp.prisma.$queryRaw`SELECT 1`));
    return Promise.all(Array.from({ length: 10 }, send));
  };

  const makeUnverifiedUser = (email = EMAIL) =>
    makeUser(testApp.prisma, { email, name: 'Maya Perera', emailVerifiedAt: null });

  /** Stores a link that was sent 5 minutes ago, and returns its raw token. */
  const makeLink = async (
    userId: string,
    overrides: Partial<Prisma.AuthTokenUncheckedCreateInput> = {},
  ) => {
    const token = generateToken();
    await testApp.prisma.authToken.create({
      data: {
        userId,
        type: 'EMAIL_VERIFY',
        tokenHash: sha256(token),
        createdAt: ago(5 * MINUTE_MS),
        expiresAt: fromNow(HOUR_MS),
        ...overrides,
      },
    });
    return token;
  };

  const findUser = (id: string) => testApp.prisma.user.findUniqueOrThrow({ where: { id } });
  const findLink = (token: string) =>
    testApp.prisma.authToken.findUniqueOrThrow({ where: { tokenHash: sha256(token) } });
  const tokenIn = (message?: MailMessage) =>
    /\/verify-email\?token=([\w-]+)/.exec(message?.text ?? '')?.[1] ?? '';

  beforeAll(async () => {
    // The rate limits have their own tests below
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

  describe('POST /api/auth/verify-email', () => {
    it('marks the user verified and the link used', async () => {
      const user = await makeUnverifiedUser();
      const token = await makeLink(user.id);

      const res = await verify(token).expect(204);

      expect(res.body).toEqual({});
      expect((await findUser(user.id)).emailVerifiedAt).toBeInstanceOf(Date);
      expect((await findLink(token)).usedAt).toBeInstanceOf(Date);
    });

    it('verifies only the owner of the link', async () => {
      const user = await makeUnverifiedUser();
      const other = await makeUnverifiedUser('other@example.com');
      const otherToken = await makeLink(other.id);

      await verify(await makeLink(user.id)).expect(204);

      expect((await findUser(other.id)).emailVerifiedAt).toBeNull();
      expect((await findLink(otherToken)).usedAt).toBeNull();
    });

    it('returns 410 TOKEN_INVALID the second time', async () => {
      const user = await makeUnverifiedUser();
      const token = await makeLink(user.id);
      await verify(token).expect(204);

      const res = await verify(token).expect(410);

      expect(res.body).toMatchObject({ statusCode: 410, code: 'TOKEN_INVALID' });
    });

    it('lets only one of several simultaneous uses win', async () => {
      const user = await makeUnverifiedUser();
      const token = await makeLink(user.id);

      const results = await tenAtOnce(() => verify(token));

      const statuses = results.map((res) => res.status).sort();
      expect(statuses).toEqual([204, ...Array<number>(9).fill(410)]);
    });

    it.each<[string, Partial<Prisma.AuthTokenUncheckedCreateInput>]>([
      ['an expired link', { expiresAt: ago(1000) }],
      ['a used or cancelled link', { usedAt: ago(1000) }],
      ['a password-reset link', { type: 'PASSWORD_RESET' }],
    ])('returns 410 for %s and verifies nobody', async (_case, overrides) => {
      const user = await makeUnverifiedUser();
      const token = await makeLink(user.id, overrides);
      const before = await findLink(token);

      const res = await verify(token).expect(410);

      expect(res.body).toMatchObject({ code: 'TOKEN_INVALID' });
      expect((await findUser(user.id)).emailVerifiedAt).toBeNull();
      expect(await findLink(token)).toEqual(before);
    });

    it('returns 410 for an unknown token', async () => {
      const res = await verify(generateToken()).expect(410);

      expect(res.body).toMatchObject({ code: 'TOKEN_INVALID' });
    });

    it('does not accept the stored hash as a token', async () => {
      const user = await makeUnverifiedUser();
      const token = await makeLink(user.id);

      await verify(sha256(token)).expect(410);
    });

    it.each([
      ['a missing token', {}],
      ['an empty token', { token: '' }],
      ['a token that is not text', { token: { not: '' } }],
      ['a huge token', { token: 'x'.repeat(201) }],
    ])('returns 422 for %s', async (_case, body) => {
      const res = await post('verify-email', body).expect(422);

      expect(res.body).toMatchObject({ code: 'VALIDATION_FAILED' });
      expect((res.body as { details: object }).details).toHaveProperty('token');
    });
  });

  describe('POST /api/auth/resend-verification', () => {
    it('emails a new link that works, valid for 24 hours', async () => {
      const user = await makeUnverifiedUser();

      await resend(EMAIL).expect(202);

      expect(sent).toHaveLength(1);
      expect(sent[0]).toMatchObject({ to: EMAIL, subject: 'Verify your email address' });
      const token = tokenIn(sent[0]);
      const lifetime = (await findLink(token)).expiresAt.getTime() - Date.now();
      expect(lifetime).toBeGreaterThan(24 * HOUR_MS - 30_000);
      expect(lifetime).toBeLessThanOrEqual(24 * HOUR_MS);

      await verify(token).expect(204);
      expect((await findUser(user.id)).emailVerifiedAt).toBeInstanceOf(Date);
    });

    it('cancels the older verify links, but not a password-reset link', async () => {
      const user = await makeUnverifiedUser();
      const oldToken = await makeLink(user.id);
      const resetToken = await makeLink(user.id, { type: 'PASSWORD_RESET' });

      await resend(EMAIL).expect(202);

      await verify(oldToken).expect(410);
      expect((await findLink(resetToken)).usedAt).toBeNull();
      await verify(tokenIn(sent[0])).expect(204);
    });

    it('finds the account whatever the letter case, and writes to the saved address', async () => {
      await makeUnverifiedUser();

      await resend('MAYA@Example.com').expect(202);

      expect(sent.map((message) => message.to)).toEqual([EMAIL]);
    });

    it('answers the same for unknown, verified and unverified emails', async () => {
      await makeUnverifiedUser();
      await makeUser(testApp.prisma, { email: 'verified@example.com' });

      const answers = [];
      for (const email of ['unknown@example.com', 'verified@example.com', EMAIL]) {
        const res = await resend(email);
        answers.push({ status: res.status, text: res.text });
      }

      expect(answers).toEqual(Array(3).fill({ status: 202, text: '' }));
      // Only the unverified account got an email
      expect(sent.map((message) => message.to)).toEqual([EMAIL]);
      expect(await testApp.prisma.authToken.count()).toBe(1);
    });

    it('sends no second email within a minute, and keeps the first link working', async () => {
      await makeUnverifiedUser();
      await resend(EMAIL).expect(202);

      await resend(EMAIL).expect(202);

      expect(sent).toHaveLength(1);
      await verify(tokenIn(sent[0])).expect(204);
    });

    it('sends again once the minute is over', async () => {
      const user = await makeUnverifiedUser();
      await makeLink(user.id, { createdAt: ago(MINUTE_MS + 1000) });

      await resend(EMAIL).expect(202);

      expect(sent).toHaveLength(1);
    });

    it('sends one email for several simultaneous requests', async () => {
      await makeUnverifiedUser();

      const results = await tenAtOnce(() => resend(EMAIL));

      expect(results.map((res) => res.status)).toEqual(Array(10).fill(202));
      expect(sent).toHaveLength(1);
    });

    it('answers the same when the email cannot be sent', async () => {
      await makeUnverifiedUser();
      vi.spyOn(testApp.app.get(MailSender), 'send').mockRejectedValue(new Error('SMTP down'));

      const res = await resend(EMAIL).expect(202);

      expect(res.text).toBe('');
    });

    it.each([
      ['an invalid email', { email: 'not-an-email' }],
      ['a missing email', {}],
    ])('returns 422 for %s', async (_case, body) => {
      const res = await post('resend-verification', body).expect(422);

      expect(res.body).toMatchObject({ code: 'VALIDATION_FAILED' });
      expect((res.body as { details: object }).details).toHaveProperty('email');
    });
  });
});

describe('email verification rate limits (e2e)', () => {
  it.each([
    ['verify-email', 60],
    ['resend-verification', 20],
  ])('%s returns 429 RATE_LIMITED after %i requests', async (path, limit) => {
    const { app } = await createTestApp();
    const attempt = () => request(app.getHttpServer()).post(`/api/auth/${path}`).send({});

    for (let i = 0; i < limit; i++) await attempt().expect(422);
    const res = await attempt().expect(429);

    expect(res.body).toMatchObject({ statusCode: 429, code: 'RATE_LIMITED' });
    await app.close();
  });
});
