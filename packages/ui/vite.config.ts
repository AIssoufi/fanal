import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

/**
 * Vitest workers of a run of this workspace alone outside the CI, as in the root
 * `vitest.config.ts`. The CI, which sets `CI` on every runner, keeps the default of Vitest.
 */
const LOCAL_MAX_WORKERS = 2;

/** Whether the tests run in the CI. */
const isCi = Boolean(process.env.CI);

/** Vite configuration of the UI kit, read by Storybook and Vitest. */
export default defineConfig({
  plugins: [react(), vanillaExtractPlugin()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    maxWorkers: isCi ? undefined : LOCAL_MAX_WORKERS,
  },
});
