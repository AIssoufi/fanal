import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import react from '@vitejs/plugin-react';
import { msw } from 'msw/vite';
import { defineConfig } from 'vitest/config';

/** Vite configuration of the web app, with its Vitest settings. */
export default defineConfig({
  // msw serves the service worker of the API mocks in development (src/mocks/browser.ts).
  plugins: [react(), vanillaExtractPlugin(), msw()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
});
