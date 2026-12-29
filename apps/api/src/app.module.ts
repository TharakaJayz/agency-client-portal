import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';

import { validateEnv } from './config/env.validation.js';
import type { Env } from './config/env.validation.js';
import { PrismaModule } from './infra/prisma/prisma.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';

@Module({
  imports: [
    // Loads .env and validates it at start-up. `isGlobal` means every module can
    // inject ConfigService without importing ConfigModule again.
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),

    // Structured JSON logs. Pretty-printed in development, one JSON line in production.
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        pinoHttp: {
          level: config.get('NODE_ENV', { infer: true }) === 'test' ? 'silent' : 'info',
          transport:
            config.get('NODE_ENV', { infer: true }) === 'development'
              ? { target: 'pino-pretty', options: { singleLine: true } }
              : undefined,
          // Never write credentials to the logs
          redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
        },
      }),
    }),

    PrismaModule,
    HealthModule,
    NotificationsModule,
    AuthModule,
  ],
})
export class AppModule {}
