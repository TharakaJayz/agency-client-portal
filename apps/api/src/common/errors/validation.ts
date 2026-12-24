import { HttpStatus } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

import { AppException } from './app-exception.js';
import { ErrorCode } from './error-codes.js';

/** Flattens class-validator errors into `{ "field.path": ["message", ...] }`. */
export function flattenValidationErrors(
  errors: ValidationError[],
  parentPath = '',
): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const error of errors) {
    const path = parentPath ? `${parentPath}.${error.property}` : error.property;
    if (error.constraints) {
      result[path] = Object.values(error.constraints);
    }
    if (error.children?.length) {
      Object.assign(result, flattenValidationErrors(error.children, path));
    }
  }
  return result;
}

/** Used as ValidationPipe's `exceptionFactory`: invalid input → 422 VALIDATION_FAILED. */
export function validationExceptionFactory(errors: ValidationError[]): AppException {
  return new AppException(
    HttpStatus.UNPROCESSABLE_ENTITY,
    ErrorCode.VALIDATION_FAILED,
    'Some fields are invalid.',
    flattenValidationErrors(errors),
  );
}
