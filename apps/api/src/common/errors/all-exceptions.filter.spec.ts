import { BadRequestException, HttpStatus, NotFoundException } from '@nestjs/common';

import { Prisma } from '../../generated/prisma/client.js';

import { toApiError } from './all-exceptions.filter.js';
import { AppException } from './app-exception.js';
import { ErrorCode } from './error-codes.js';
import { flattenValidationErrors } from './validation.js';

describe('toApiError', () => {
  it('keeps the code and details of an AppException', () => {
    const error = new AppException(HttpStatus.FORBIDDEN, ErrorCode.PLAN_LIMIT_REACHED, 'Limit.', {
      limit: 2,
    });
    expect(toApiError(error)).toEqual({
      statusCode: 403,
      code: 'PLAN_LIMIT_REACHED',
      message: 'Limit.',
      details: { limit: 2 },
    });
  });

  it('gives Nest exceptions a code from their status', () => {
    expect(toApiError(new NotFoundException('Cannot GET /x'))).toEqual({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'Not found.',
    });
    expect(toApiError(new BadRequestException('Bad JSON')).code).toBe('BAD_REQUEST');
  });

  it('maps Prisma unique and not-found errors', () => {
    const unique = new Prisma.PrismaClientKnownRequestError('dup', {
      code: 'P2002',
      clientVersion: 'test',
    });
    const missing = new Prisma.PrismaClientKnownRequestError('missing', {
      code: 'P2025',
      clientVersion: 'test',
    });
    expect(toApiError(unique)).toMatchObject({ statusCode: 409, code: 'CONFLICT' });
    expect(toApiError(missing)).toMatchObject({ statusCode: 404, code: 'NOT_FOUND' });
  });

  it('hides unknown errors behind a generic 500', () => {
    expect(toApiError(new Error('db password is hunter2'))).toEqual({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong. Please try again.',
    });
  });
});

describe('flattenValidationErrors', () => {
  it('uses dotted paths for nested fields', () => {
    expect(
      flattenValidationErrors([
        { property: 'name', constraints: { isNotEmpty: 'name should not be empty' } },
        {
          property: 'address',
          children: [{ property: 'city', constraints: { isString: 'city must be a string' } }],
        },
      ]),
    ).toEqual({ name: ['name should not be empty'], 'address.city': ['city must be a string'] });
  });
});
