import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import react from '@vitejs/plugin-react';
import { msw } from 'msw/vite';
import { configDefaults, defineConfig } from 'vitest/config';

import { preloadFonts } from './vite-plugins/preloadFonts';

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
  },
});
