import { defineConfig } from 'vitest/config';

/**
 * Root Vitest configuration: runs the tests of every JavaScript workspace and of the root
 * `scripts` folder in one pass. Each workspace keeps its own config file (environment, plugins,
 * setup files); the scripts, without one, run in Node with the defaults.
 */
export default defineConfig({
  test: {
    projects: ['apps/web', 'packages/*', 'scripts'],
  },
});
