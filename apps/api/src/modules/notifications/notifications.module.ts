import { Module } from '@nestjs/common';

import { MailModule } from '../../infra/mail/mail.module.js';

import { NotificationsService } from './notifications.service.js';

/** Feature modules import this to send emails. */
@Module({
  imports: [MailModule],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
