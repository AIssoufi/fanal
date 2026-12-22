import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import react from '@vitejs/plugin-react';
import { msw } from 'msw/vite';
import { configDefaults, defineConfig } from 'vitest/config';

import { preloadFonts } from './vite-plugins/preloadFonts';

/**
 * Vitest workers of a run of this workspace alone outside the CI, as in the root
 * `vitest.config.ts`. The CI, which sets `CI` on every runner, keeps the default of Vitest.
 */
const LOCAL_MAX_WORKERS = 2;

/**
 * Timeout of a test of this workspace outside the CI, where several sessions may load the machine.
 * The CI keeps the default of Vitest, 5 s, to catch a test that has become slow.
 */
const LOCAL_TEST_TIMEOUT_MS = 15_000;

/** Whether the tests run in the CI. */
const isCi = Boolean(process.env.CI);

/** Vite configuration of the web app, with its Vitest settings. */
export default defineConfig({
  // msw serves the service worker of the API mocks in development (src/mocks/browser.ts).
  // preloadFonts preloads the fonts of the first screen in the index.html of a build.
  plugins: [react(), vanillaExtractPlugin(), msw(), preloadFonts()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // The user journeys of e2e/ run in a browser with Playwright (`pnpm e2e`).
    exclude: [...configDefaults.exclude, 'e2e/**'],
    maxWorkers: isCi ? undefined : LOCAL_MAX_WORKERS,
    testTimeout: isCi ? undefined : LOCAL_TEST_TIMEOUT_MS,
  },
});
