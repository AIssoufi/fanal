import { defineConfig, devices } from '@playwright/test';

/** Port of the server of the journeys, apart from the dev server (5173) and the preview (4173). */
const E2E_PORT = 4180;

/** Address that the server of the journeys listens on, the IPv4 loopback on every system. */
const E2E_HOST = '127.0.0.1';

/** Address of the app under test, the base of every `page.goto()`. */
const BASE_URL = `http://${E2E_HOST}:${String(E2E_PORT)}`;

/** Longest wait for the build and the start of the server, in milliseconds. */
const WEB_SERVER_TIMEOUT_MS = 120_000;

/** Whether the journeys run in the CI, which sets `CI` on every runner. */
const isCi = Boolean(process.env.CI);

/**
 * Playwright configuration of the user journeys of `e2e/`. They run against the production build,
 * served by `vite preview`: what users get, without the reloads of the dev server. A desktop
 * Chrome window shows the sidebar; the tablet and phone sizes come with ticket T22.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // A `test.only` left behind would skip every other journey of the CI.
  forbidOnly: isCi,
  // No second try: a journey that fails once in a while is a bug to fix, not to hide.
  retries: 0,
  reporter: isCi
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'desktop-chrome', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `pnpm build && pnpm preview --host ${E2E_HOST} --port ${String(E2E_PORT)} --strictPort`,
    url: BASE_URL,
    // A server already on the port may be another app: fail instead of testing it.
    reuseExistingServer: false,
    timeout: WEB_SERVER_TIMEOUT_MS,
  },
});
