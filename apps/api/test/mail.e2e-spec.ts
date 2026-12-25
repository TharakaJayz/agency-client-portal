import { randomUUID } from 'node:crypto';

import { NotificationsService } from '../src/modules/notifications/notifications.service.js';

import { createTestApp } from './helpers/app.js';
import type { TestApp } from './helpers/app.js';

const MAILPIT_URL = process.env['MAILPIT_URL'] ?? 'http://localhost:8025';

interface MailpitSearch {
  messages: { ID: string }[];
}

interface MailpitMessage {
  Subject: string;
  From: { Address: string };
  HTML: string;
  Text: string;
}

/** Reads the only email delivered to this address back from Mailpit. */
async function readEmail(to: string): Promise<MailpitMessage> {
  const query = encodeURIComponent(`to:"${to}"`);
  const search = await fetch(`${MAILPIT_URL}/api/v1/search?query=${query}`);
  const { messages } = (await search.json()) as MailpitSearch;
  expect(messages).toHaveLength(1);

  const message = await fetch(`${MAILPIT_URL}/api/v1/message/${messages[0]?.ID ?? ''}`);
  return (await message.json()) as MailpitMessage;
}

describe('Mail (e2e, through Mailpit)', () => {
  let testApp: TestApp;
  let notifications: NotificationsService;

  beforeAll(async () => {
    testApp = await createTestApp();
    notifications = testApp.app.get(NotificationsService);
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  it.each([
    ['sendVerifyEmail', '/verify-email', 'Verify your email address'],
    ['sendPasswordReset', '/reset-password', 'Reset your password'],
  ] as const)('%s delivers a real email', async (method, path, subject) => {
    const to = `maya-${randomUUID()}@example.com`;

    await notifications[method]({ to, name: 'Maya', token: 'token-123' });

    const email = await readEmail(to);
    expect(email.Subject).toBe(subject);
    expect(email.From.Address).toBe('noreply@example.com');
    expect(email.HTML).toContain(`${path}?token=token-123`);
    expect(email.Text).toContain(`${path}?token=token-123`);
  });
});
