import { HttpException, HttpStatus } from '@nestjs/common';

import { ErrorCode } from './error-codes.js';
import type { ApiError } from './error-codes.js';

/**
 * The one exception feature code should throw. It carries the HTTP status, a
 * machine-readable code and optional details, e.g.
 *   throw new AppException(HttpStatus.CONFLICT, ErrorCode.NAME_TAKEN, 'A client with this name already exists.');
 */
export class AppException extends HttpException {
  constructor(
    status: HttpStatus,
    readonly code: ErrorCode,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message, status);
  }

  toBody(): ApiError {
    return {
      statusCode: this.getStatus(),
      code: this.code,
      message: this.message,
      ...(this.details ? { details: this.details } : {}),
    };
  }

  /** Shortcut for the most common case: hide whether a row exists (ADR-004). */
  static notFound(message = 'Not found.'): AppException {
    return new AppException(HttpStatus.NOT_FOUND, ErrorCode.NOT_FOUND, message);
  }
}
