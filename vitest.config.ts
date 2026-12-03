import { defineConfig } from 'vitest/config';

/**
 * Root Vitest configuration: runs the tests of every JavaScript workspace in one pass.
 * Each project keeps its own config file (environment, plugins, setup files).
 */
export default defineConfig({
  test: {
    projects: ['apps/web', 'packages/*'],
  },
});
