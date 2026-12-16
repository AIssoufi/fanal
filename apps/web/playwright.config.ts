import { resolve } from 'node:path';

import { defineConfig, devices } from '@playwright/test';

import { API_PORT, API_URL, E2E_DATABASE_URL, E2E_HOST, WEB_PORT, WEB_URL } from './e2e/servers';

/** Longest wait for the build and the start of the web app, in milliseconds. */
const WEB_SERVER_TIMEOUT_MS = 120_000;

/** Longest wait for the database, its migrations and the start of the API, in milliseconds. */
const API_SERVER_TIMEOUT_MS = 120_000;

/** Folder of the API, where its commands run. */
const API_DIR = resolve(import.meta.dirname, '../api');

/**
 * Sign-ups that the API of the journeys accepts from an IP address in an hour, 5 in production:
 * every journey signs up from the loopback, and an accepted invitation counts as a sign-up.
 */
const E2E_SIGNUPS_PER_HOUR = 50;

/**
 * Journey that reads the e-mails it sends in the output of `fanal dispatch`: it runs once the
 * others are done, since the dispatch of the publishing journey would send them first.
 */
const REVIEW_JOURNEY = /review\.spec\.ts$/u;

/**
 * Journey of the roles, which reads the e-mail of its invitation in the output of `fanal dispatch`
 * too: it runs once the review journey is done, so that each takes its own e-mails.
 */
const ROLES_JOURNEY = /roles\.spec\.ts$/u;

/** Whether the journeys run in the CI, which sets `CI` on every runner. */
const isCi = Boolean(process.env.CI);

/**
 * Workers of a run outside the CI: the machine of the coding agents, 4 threads, runs several
 * sessions at once, and each worker opens its own Chromium. The CI keeps the default of
 * Playwright.
 */
const LOCAL_WORKERS = 1;

/**
 * Empties the database of the journeys, migrates it and writes the demo in it, then starts the
 * API on it: each run starts from the demo alone, which "Essayer la démo" opens.
 */
const API_COMMAND = [
  'uv run fanal recreate-database',
  'uv run alembic upgrade head',
  'uv run fanal seed',
  `uv run uvicorn fanal.main:app --host ${E2E_HOST} --port ${String(API_PORT)}`,
].join(' && ');

/**
 * Playwright configuration of the user journeys of `e2e/`. They run against the production build,
 * served by `vite preview`: what users get, without the reloads of the dev server. It calls the
 * real API, started on a database that holds the demo alone, which needs a Postgres server (`docker compose up -d
 * db`) and uv. A desktop Chrome window shows the sidebar; `e2e/responsive.spec.ts` resizes it to
 * the phone and tablet sizes of the mockups.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: isCi ? undefined : LOCAL_WORKERS,
  // A `test.only` left behind would skip every other journey of the CI.
  forbidOnly: isCi,
  // No second try: a journey that fails once in a while is a bug to fix, not to hide.
  retries: 0,
  reporter: isCi
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: WEB_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    // Creates the account that the other journeys sign in with, once the servers run.
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'desktop-chrome',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
      testIgnore: [REVIEW_JOURNEY, ROLES_JOURNEY],
    },
    {
      name: 'review',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['desktop-chrome'],
      testMatch: REVIEW_JOURNEY,
    },
    {
      name: 'roles',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['review'],
      testMatch: ROLES_JOURNEY,
    },
  ],
  webServer: [
    {
      command: API_COMMAND,
      cwd: API_DIR,
      env: {
        DATABASE_URL: E2E_DATABASE_URL,
        CORS_ORIGINS: WEB_URL,
        // Where the API sends the browser back once a social account is connected.
        WEB_APP_URL: WEB_URL,
        // Empty: the API draws its own signing key, and sends no error to Sentry.
        JWT_SECRET: '',
        SENTRY_DSN: '',
        // Empty: the sign-in with Google stays off, whatever the `.env` of the API says.
        GOOGLE_CLIENT_ID: '',
        GOOGLE_CLIENT_SECRET: '',
        SIGNUPS_PER_HOUR: String(E2E_SIGNUPS_PER_HOUR),
      },
      url: `${API_URL}/health`,
      // A server already on the port may be another API: fail instead of testing it.
      reuseExistingServer: false,
      timeout: API_SERVER_TIMEOUT_MS,
    },
    {
      command: `pnpm build && pnpm preview --host ${E2E_HOST} --port ${String(WEB_PORT)} --strictPort`,
      env: { VITE_API_URL: API_URL },
      url: WEB_URL,
      reuseExistingServer: false,
      timeout: WEB_SERVER_TIMEOUT_MS,
    },
  ],
});
