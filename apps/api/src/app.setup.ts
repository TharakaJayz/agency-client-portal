import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';

import { AllExceptionsFilter } from './common/errors/all-exceptions.filter.js';
import { validationExceptionFactory } from './common/errors/validation.js';
import { TrimStringsPipe } from './common/pipes/trim-strings.pipe.js';

/**
 * App-wide settings. Lives in its own function so main.ts and the e2e tests
 * start the app in exactly the same way.
 */
export function configureApp(app: INestApplication): void {
  app.useLogger(app.get(Logger));
  app.setGlobalPrefix('api');
  app.use(helmet());
  app.use(cookieParser());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalPipes(
    new TrimStringsPipe(),
    new ValidationPipe({
      whitelist: true, // drop properties the DTO doesn't declare
      forbidNonWhitelisted: true, // ...and reject requests that send them
      transform: true, // turn plain JSON into DTO instances, convert types
      exceptionFactory: validationExceptionFactory, // 422 VALIDATION_FAILED with per-field details
    }),
  );
}
