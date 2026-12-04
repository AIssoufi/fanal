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

/**
 * Start of the `type` of the problems of Fanal, followed by their code, such as
 * `https://fanal.issoufi.fr/problems/email-taken`. The app picks its message from the code.
 */
export const PROBLEM_TYPE_BASE = 'https://fanal.issoufi.fr/problems/';

/** Header of a 429 that tells how long to wait before trying again. */
export const RETRY_AFTER_HEADER = 'Retry-After';

/** Value of `Retry-After` in seconds, such as "720"; the date form is not read. */
export const RETRY_AFTER_SECONDS = /^\d+$/;

/** Key of the health check in the query cache. */
export const HEALTH_QUERY_KEY = ['health'] as const;

/** Start of the key of a password reset link in the query cache, before its token. */
export const PASSWORD_RESET_LINK_QUERY_KEY = 'password-reset-link';

/** Key of the profile of the signed-in user in the query cache. */
export const PROFILE_QUERY_KEY = ['profile'] as const;

/** Start of the keys of the lists of posts in the query cache, before their filters. */
export const POSTS_QUERY_KEY = 'posts';

/** Statuses of the posts of the Drafts screen and of the count of the sidebar. */
export const DRAFT_STATUSES = ['draft'] as const;
