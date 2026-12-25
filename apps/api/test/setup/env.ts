/**
 * Runs before every e2e test file (vitest `setupFiles`). Values already in
 * process.env win over .env, so this points the whole app at the test database.
 */
import { TEST_DATABASE_URL } from './test-database.js';

process.env['NODE_ENV'] = 'test';
process.env['DATABASE_URL'] = TEST_DATABASE_URL;
process.env['DIRECT_URL'] = TEST_DATABASE_URL;
