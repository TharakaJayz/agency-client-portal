import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Point the app at the *_test database, and migrate it once before the run
    setupFiles: ['./test/setup/env.ts'],
    globalSetup: ['./test/setup/global-setup.ts'],
    // The files share one database, so run them one at a time
    fileParallelism: false,
  },
});
