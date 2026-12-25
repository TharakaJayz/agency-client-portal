import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';

import { NotificationsModule } from '../notifications/notifications.module.js';

import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

@Module({
  // The default limit is only a fallback: each limited route sets its own with @Throttle
  imports: [NotificationsModule, ThrottlerModule.forRoot([{ limit: 20, ttl: 60_000 }])],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
