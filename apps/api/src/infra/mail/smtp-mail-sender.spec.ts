import type { ConfigService } from '@nestjs/config';

import type { Env } from '../../config/env.validation.js';

import { MailSender } from './mail-sender.js';
import { SmtpMailSender } from './smtp-mail-sender.js';

const { createTransport, sendMail } = vi.hoisted(() => {
  const sendMail = vi.fn();
  return { sendMail, createTransport: vi.fn(() => ({ sendMail })) };
});

// Replaces the real library, so no email leaves the test
vi.mock('nodemailer', () => ({ createTransport, default: { createTransport } }));

function createSender(overrides: Partial<Env> = {}): SmtpMailSender {
  const env: Partial<Env> = {
    SMTP_HOST: 'localhost',
    SMTP_PORT: 1025,
    MAIL_FROM: 'Agency Portal <noreply@example.com>',
    ...overrides,
  };
  const config = { get: (key: keyof Env) => env[key], getOrThrow: (key: keyof Env) => env[key] };
  return new SmtpMailSender(config as unknown as ConfigService<Env, true>);
}

const message = { to: 'maya@example.com', subject: 'Hello', html: '<p>Hi</p>', text: 'Hi' };

describe('SmtpMailSender', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sendMail.mockResolvedValue({ messageId: '1' });
  });

  it('is a MailSender, so Nest can inject it wherever MailSender is asked for', () => {
    expect(createSender()).toBeInstanceOf(MailSender);
  });

  it('sends the message with MAIL_FROM as the sender', async () => {
    await createSender().send(message);

    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail).toHaveBeenCalledWith({
      from: 'Agency Portal <noreply@example.com>',
      ...message,
    });
  });

  it('connects without TLS on port 1025 (Mailpit)', () => {
    createSender();

    expect(createTransport).toHaveBeenCalledWith(
      expect.objectContaining({ host: 'localhost', port: 1025, secure: false }),
    );
  });

  it('connects with TLS on port 465 (Gmail)', () => {
    createSender({ SMTP_HOST: 'smtp.gmail.com', SMTP_PORT: 465 });

    expect(createTransport).toHaveBeenCalledWith(
      expect.objectContaining({ host: 'smtp.gmail.com', port: 465, secure: true }),
    );
  });

  it('logs in when a user and password are set', () => {
    createSender({ SMTP_USER: 'user@example.com', SMTP_PASS: 'app-password' });

    expect(createTransport).toHaveBeenCalledWith(
      expect.objectContaining({ auth: { user: 'user@example.com', pass: 'app-password' } }),
    );
  });

  it.each([
    ['neither is set', {}],
    ['only the user is set', { SMTP_USER: 'user@example.com' }],
    ['only the password is set', { SMTP_PASS: 'app-password' }],
  ])('does not log in when %s', (_case, overrides) => {
    createSender(overrides);

    expect(createTransport).toHaveBeenCalledTimes(1);
    expect(createTransport).not.toHaveBeenCalledWith(
      expect.objectContaining({ auth: expect.anything() as unknown }),
    );
  });

  it('gives up after 10 seconds instead of keeping the user waiting', () => {
    createSender();

    expect(createTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 10_000,
      }),
    );
  });

  it('lets a delivery error reach the caller', async () => {
    sendMail.mockRejectedValue(new Error('Connection refused'));

    await expect(createSender().send(message)).rejects.toThrow('Connection refused');
  });
});
