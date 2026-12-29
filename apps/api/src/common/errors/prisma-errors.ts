import { Prisma } from '../../generated/prisma/client.js';

/** The part of `error.meta` that names the broken constraint (Prisma 7 with a driver adapter). */
interface UniqueViolationMeta {
  driverAdapterError?: { cause?: { constraint?: { index?: string } } };
}

/**
 * True when a write failed because this unique index already holds the value, e.g.
 * `isUniqueViolation(error, 'users_email_key')`. Index names are in prisma/migrations.
 */
export function isUniqueViolation(error: unknown, index: string): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
    return false;
  }
  const meta = error.meta as UniqueViolationMeta | undefined;
  return meta?.driverAdapterError?.cause?.constraint?.index === index;
}
