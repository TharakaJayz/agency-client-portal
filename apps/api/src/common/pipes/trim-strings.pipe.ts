import { Injectable } from '@nestjs/common';
import type { ArgumentMetadata, PipeTransform } from '@nestjs/common';

/** Spaces are part of a password, so these fields are left exactly as typed. */
const KEEP_AS_TYPED = new Set(['password']);

function trimDeep(value: unknown): unknown {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.map(trimDeep);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, KEEP_AS_TYPED.has(k) ? v : trimDeep(v)]),
    );
  }
  return value;
}

/**
 * Trims every string in request bodies before validation (API contract: "Strings are
 * trimmed"), so "  " fails `@IsNotEmpty()`. Passwords are the exception.
 */
@Injectable()
export class TrimStringsPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    return metadata.type === 'body' ? trimDeep(value) : value;
  }
}
