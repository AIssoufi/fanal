import { defineConfig } from 'vitest/config';

/**
 * Workers of a run outside the CI: the machine of the coding agents, 4 threads, runs several
 * sessions at once. The CI, which sets `CI` on every runner, keeps the default of Vitest.
 */
const LOCAL_MAX_WORKERS = 2;

/** Whether the tests run in the CI. */
const isCi = Boolean(process.env.CI);

/**
 * Root Vitest configuration: runs the tests of every JavaScript workspace and of the root
 * `scripts` folder in one pass. Each workspace keeps its own config file (environment, plugins,
 * setup files); the scripts, without one, run in Node with the defaults. The workers of a run
 * are the ones of this file, whatever the workspaces say.
 */
export default defineConfig({
  test: {
    projects: ['apps/web', 'packages/*', 'scripts'],
    maxWorkers: isCi ? undefined : LOCAL_MAX_WORKERS,
  },
});
