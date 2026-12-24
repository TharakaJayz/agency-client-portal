import { Catch, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';

import { Prisma } from '../../generated/prisma/client.js';

import { AppException } from './app-exception.js';
import { ErrorCode } from './error-codes.js';
import type { ApiError } from './error-codes.js';

/** Default code for an HttpException that isn't an AppException (e.g. Nest's own 404). */
const CODE_BY_STATUS: Record<number, ErrorCode> = {
  400: ErrorCode.BAD_REQUEST,
  401: ErrorCode.UNAUTHENTICATED,
  403: ErrorCode.FORBIDDEN,
  404: ErrorCode.NOT_FOUND,
  409: ErrorCode.CONFLICT,
  410: ErrorCode.TOKEN_INVALID,
  422: ErrorCode.VALIDATION_FAILED,
  429: ErrorCode.RATE_LIMITED,
};

/** Turns any thrown error into the standard `{ statusCode, code, message, details }` body. */
export function toApiError(exception: unknown): ApiError {
  if (exception instanceof AppException) {
    return exception.toBody();
  }

  if (exception instanceof HttpException) {
    const statusCode = exception.getStatus();
    return {
      statusCode,
      code: CODE_BY_STATUS[statusCode] ?? ErrorCode.INTERNAL_ERROR,
      message: statusCode === 404 ? 'Not found.' : exception.message,
    };
  }

  if (exception instanceof Prisma.PrismaClientKnownRequestError) {
    // Unique constraint hit that a service didn't turn into a specific code
    if (exception.code === 'P2002') {
      return { statusCode: 409, code: ErrorCode.CONFLICT, message: 'This already exists.' };
    }
    // Record to update or delete not found
    if (exception.code === 'P2025') {
      return { statusCode: 404, code: ErrorCode.NOT_FOUND, message: 'Not found.' };
    }
  }

  return {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    code: ErrorCode.INTERNAL_ERROR,
    message: 'Something went wrong. Please try again.',
  };
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const body = toApiError(exception);
    if (body.statusCode >= 500) {
      // Unexpected: log the real error, never send its details to the client
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }
    host.switchToHttp().getResponse<Response>().status(body.statusCode).json(body);
  }
}
