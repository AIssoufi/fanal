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
 * setup files); the scripts, without one, are declared here, extend this file and run in Node.
 *
 * Vitest applies the `maxWorkers` of each project, not the one of this file, and refuses to run
 * projects whose values differ: the limit here, which the scripts inherit, must stay equal to the
 * one of every workspace.
 */
export default defineConfig({
  test: {
    projects: [
      'apps/web',
      'packages/*',
      { extends: true, test: { name: 'scripts', root: './scripts' } },
    ],
    maxWorkers: isCi ? undefined : LOCAL_MAX_WORKERS,
  },
});
