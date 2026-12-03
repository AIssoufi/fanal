/** Address of the API when `VITE_API_URL` is not set: the local API of `pnpm api:dev`. */
export const DEFAULT_API_URL = 'http://localhost:8000';

/** Slashes at the end of an address, dropped so that the routes join it with a single one. */
export const TRAILING_SLASHES = /\/+$/;

/** Lowest HTTP status of a client error, such as 404 for a post that does not exist. */
export const CLIENT_ERROR_MIN_STATUS = 400;

/** Lowest HTTP status of a server error, such as 503 while the API restarts. */
export const SERVER_ERROR_MIN_STATUS = 500;

/** Highest HTTP status, the last of the server errors. */
export const MAX_HTTP_STATUS = 599;

/**
 * New tries of a read that fails on a server or network error, before it gives up. A client
 * error (4xx) is never tried again: the same request would fail the same way.
 */
export const MAX_READ_RETRIES = 2;

/** Text members of a problem details body (RFC 9457), kept when they are strings. */
export const PROBLEM_TEXT_MEMBERS = ['type', 'title', 'detail', 'instance'] as const;

/** Key of the health check in the query cache. */
export const HEALTH_QUERY_KEY = ['health'] as const;
