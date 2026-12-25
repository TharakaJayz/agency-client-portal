import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';

import type { Env } from '../../config/env.validation.js';

import { NotificationsService } from './notifications.service.js';

const send = vi.fn();
const config = {
  get: () => 'https://portal.test',
  getOrThrow: () => 'https://portal.test',
} as unknown as ConfigService<Env, true>;

describe('NotificationsService', () => {
  let service: NotificationsService;
  let logged: unknown[][];

  beforeEach(() => {
    send.mockReset().mockResolvedValue(undefined);
    logged = [];
    for (const level of ['log', 'warn', 'error', 'debug'] as const) {
      vi.spyOn(Logger.prototype, level).mockImplementation((...args: unknown[]) => {
        logged.push(args);
      });
    }
    service = new NotificationsService({ send }, config);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe.each([
    ['sendVerifyEmail', '/verify-email', 'Verify your email address', '24 hours'],
    ['sendPasswordReset', '/reset-password', 'Reset your password', '1 hour'],
  ] as const)('%s', (method, path, subject, expiry) => {
    const input = { to: 'maya@example.com', name: 'Maya', token: 'secret-token_123' };

    it('sends one email with the right link, subject and expiry', async () => {
      await service[method](input);

      const link = `https://portal.test${path}?token=secret-token_123`;
      expect(send).toHaveBeenCalledTimes(1);
      expect(send).toHaveBeenCalledWith({
        to: 'maya@example.com',
        subject,
        html: expect.stringContaining(link) as unknown,
        text: expect.stringContaining(link) as unknown,
      });
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({ text: expect.stringContaining(expiry) as unknown }),
      );
    });

    it('URL-encodes the token', async () => {
      await service[method]({ ...input, token: 'a&b=c' });

      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({ text: expect.stringContaining('?token=a%26b%3Dc') as unknown }),
      );
    });

    it('logs a failed delivery and does not throw', async () => {
      send.mockRejectedValue(new Error('SMTP down'));

      await expect(service[method](input)).resolves.toBeUndefined();
      expect(logged.length).toBeGreaterThan(0);
    });

    it('never logs the token', async () => {
      await service[method](input);
      send.mockRejectedValue(new Error('SMTP down'));
      await service[method](input);

      expect(send).toHaveBeenCalledTimes(2);
      expect(logged.flat().map(String).join(' ')).not.toContain(input.token);
    });
  });
});
