/** Address that the servers of the journeys listen on, the IPv4 loopback on every system. */
export const E2E_HOST = '127.0.0.1';

/** Port of the web app of the journeys, apart from the dev server (5173) and the preview (4173). */
export const WEB_PORT = 4180;

/** Port of the API of the journeys, apart from the one of `pnpm api:dev` (8000). */
export const API_PORT = 8010;

/** Address of the web app under test, the base of every `page.goto()`. */
export const WEB_URL = `http://${E2E_HOST}:${String(WEB_PORT)}`;

/**
 * Address of the API of the journeys. The web app and the API share the site of the loopback, so
 * that the browser sends the cookie of the refresh token, as in production.
 */
export const API_URL = `http://${E2E_HOST}:${String(API_PORT)}`;

/**
 * Database of the journeys, emptied before each run, then migrated: by default next to the
 * database of `docker compose up -d db`, as the CI provides it. `E2E_DATABASE_URL` points to
 * another server; its name must end with `_e2e` (`fanal recreate-database`).
 */
export const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ?? 'postgresql+psycopg://fanal:fanal@127.0.0.1:5432/fanal_e2e';
