import type { PrismaService } from '../../src/infra/prisma/prisma.service.js';

/**
 * Empties every table (keeps the schema and the migrations table). Call it in
 * `beforeEach` or `beforeAll` so each test file starts from a clean database and
 * tests don't depend on the order they run in.
 */
export async function truncateAll(prisma: PrismaService): Promise<void> {
  const [row] = await prisma.$queryRaw<{ db: string }[]>`SELECT current_database() AS db`;
  const db = row?.db ?? '';
  if (!db.endsWith('_test')) {
    throw new Error(`Refusing to truncate "${db}": e2e tests must use a *_test database.`);
  }

  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length === 0) return;

  const list = tables.map(({ tablename }) => `"public"."${tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
}
