import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import { defineConfig } from 'vitest/config';

/**
 * Vitest workers of a run of this workspace alone outside the CI, as in the root
 * `vitest.config.ts`. The CI, which sets `CI` on every runner, keeps the default of Vitest.
 */
const LOCAL_MAX_WORKERS = 2;

/** Whether the tests run in the CI. */
const isCi = Boolean(process.env.CI);

/** Vitest settings of the tokens package: the plugin compiles the `.css.ts` theme files. */
export default defineConfig({
  plugins: [vanillaExtractPlugin()],
  test: {
    environment: 'node',
    maxWorkers: isCi ? undefined : LOCAL_MAX_WORKERS,
  },
});
