import { Module } from '@nestjs/common';

import { MailSender } from './mail-sender.js';
import { SmtpMailSender } from './smtp-mail-sender.js';

/** Whoever asks for MailSender gets SmtpMailSender. Moving to Resend changes only this line. */
@Module({
  providers: [{ provide: MailSender, useClass: SmtpMailSender }],
  exports: [MailSender],
})
export class MailModule {}
