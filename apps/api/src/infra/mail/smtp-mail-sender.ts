import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
import type { Transporter } from 'nodemailer';

import type { Env } from '../../config/env.validation.js';

import { MailSender } from './mail-sender.js';
import type { MailMessage } from './mail-sender.js';

/** Port 465 expects an encrypted connection from the start. Mailpit (1025) has no TLS. */
const TLS_PORT = 465;

/** Nodemailer waits minutes by default; the user's request would hang for that long. */
const TIMEOUT_MS = 10_000;

/** Delivers email over SMTP with Nodemailer: Mailpit locally, Gmail in production. */
@Injectable()
export class SmtpMailSender extends MailSender {
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor(config: ConfigService<Env, true>) {
    super();
    const port = config.get('SMTP_PORT', { infer: true });
    const user = config.get('SMTP_USER', { infer: true });
    const pass = config.get('SMTP_PASS', { infer: true });

    this.from = config.get('MAIL_FROM', { infer: true });
    this.transporter = createTransport({
      host: config.get('SMTP_HOST', { infer: true }),
      port,
      secure: port === TLS_PORT,
      auth: user && pass ? { user, pass } : undefined,
      connectionTimeout: TIMEOUT_MS,
      greetingTimeout: TIMEOUT_MS,
      socketTimeout: TIMEOUT_MS,
    });
  }

  async send(message: MailMessage): Promise<void> {
    await this.transporter.sendMail({ from: this.from, ...message });
  }
}
