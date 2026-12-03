import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

/** Vite configuration of the web app, with its Vitest settings. */
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
});
