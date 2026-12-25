import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { Env } from '../../config/env.validation.js';
import { MailSender } from '../../infra/mail/mail-sender.js';

import type { EmailContent } from './templates/layout.js';
import { passwordResetTemplate } from './templates/password-reset.js';
import { verifyEmailTemplate } from './templates/verify-email.js';

export interface TokenEmailInput {
  to: string;
  name: string;
  /** The raw token. It goes only into the link: never log it. */
  token: string;
}

/**
 * Decides what each email says and where its link goes, then hands it to MailSender.
 * Call it after the database commit. It never throws: a mail failure must not undo or
 * break the user's action (ADR-009).
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly mail: MailSender,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async sendVerifyEmail({ to, name, token }: TokenEmailInput): Promise<void> {
    const link = this.buildLink('/verify-email', token);
    await this.deliver(to, verifyEmailTemplate({ name, link }));
  }

  async sendPasswordReset({ to, name, token }: TokenEmailInput): Promise<void> {
    const link = this.buildLink('/reset-password', token);
    await this.deliver(to, passwordResetTemplate({ name, link }));
  }

  /** A web app link with the token in the query string, URL-encoded. */
  private buildLink(path: string, token: string): string {
    const url = new URL(path, this.config.get('WEB_URL', { infer: true }));
    url.searchParams.set('token', token);
    return url.toString();
  }

  private async deliver(to: string, content: EmailContent): Promise<void> {
    try {
      await this.mail.send({ to, ...content });
    } catch (error) {
      // The subject says which email failed. The content is left out: it holds the token.
      this.logger.error(`Could not send the "${content.subject}" email`, error);
    }
  }
}
