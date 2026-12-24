/** The database the e2e tests use. Never the development database. */
export const TEST_DATABASE_URL =
  process.env['TEST_DATABASE_URL'] ?? 'postgresql://app:app@localhost:5433/agency_test';
