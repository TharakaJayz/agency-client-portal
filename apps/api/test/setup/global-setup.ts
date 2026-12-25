/**
 * Runs once before all e2e tests (vitest `globalSetup`): brings the test
 * database's schema up to date with the committed migrations.
 */
import { execSync } from 'node:child_process';

import { TEST_DATABASE_URL } from './test-database.js';

export default function setup(): void {
  execSync('pnpm exec prisma migrate deploy', {
    stdio: 'pipe',
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL, DIRECT_URL: TEST_DATABASE_URL },
  });
}
