import type { PostStatus } from './types';

/** Address of the API when `VITE_API_URL` is not set: the local API of `pnpm api:dev`. */
export const DEFAULT_API_URL = 'http://localhost:8000';

/** Slashes at the end of an address, dropped so that the routes join it with a single one. */
export const TRAILING_SLASHES = /\/+$/;

/** Status of the answer to a resource that does not exist, such as a post of another workspace. */
export const NOT_FOUND_STATUS = 404;

/** Status of the answer to a change that the state of a post refuses, such as a post gone out. */
export const CONFLICT_STATUS = 409;

/** Status of the answer to a request that the API refuses, such as a post id that is no UUID. */
export const UNPROCESSABLE_STATUS = 422;

/**
 * Statuses of the answers that refuse a change for the state of a resource: 409 for a post that
 * already went out, 422 for a draft whose planned date has passed.
 */
export const REFUSAL_STATUSES: readonly number[] = [CONFLICT_STATUS, UNPROCESSABLE_STATUS];

/**
 * Statuses of the read of a post that names no post: 404 for a post gone or of another workspace,
 * 422 for an id that is no UUID, such as the end of a mistyped address.
 */
export const MISSING_POST_STATUSES: readonly number[] = [NOT_FOUND_STATUS, UNPROCESSABLE_STATUS];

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

/** Code of the problem of an action that the shared account of the demo may not do (403). */
export const DEMO_ACCOUNT_LOCKED_PROBLEM = 'demo-account-locked';

/** Header of a 429 that tells how long to wait before trying again. */
export const RETRY_AFTER_HEADER = 'Retry-After';

/** Value of `Retry-After` in seconds, such as "720"; the date form is not read. */
export const RETRY_AFTER_SECONDS = /^\d+$/;

/** Key of the health check in the query cache. */
export const HEALTH_QUERY_KEY = ['health'] as const;

/** Start of the key of a password reset link in the query cache, before its token. */
export const PASSWORD_RESET_LINK_QUERY_KEY = 'password-reset-link';

/** Key of the address of a sign-up with Google in the query cache, which its cookie keeps. */
export const GOOGLE_SIGN_UP_QUERY_KEY = ['google-sign-up'] as const;

/** Key of the profile of the signed-in user in the query cache. */
export const PROFILE_QUERY_KEY = ['profile'] as const;

/** Key of what the deletion of the account of the user removes and leaves, in the query cache. */
export const DELETION_PREVIEW_QUERY_KEY = ['deletion-preview'] as const;

/** Start of the keys of the lists of posts in the query cache, before their filters. */
export const POSTS_QUERY_KEY = 'posts';

/**
 * Second part of the key of the queries of the calendar, after {@link POSTS_QUERY_KEY}: a change of
 * a post reads the calendar again too.
 */
export const CALENDAR_QUERY_KEY = 'calendar';

/** Second part of the key of the query of one post, after {@link POSTS_QUERY_KEY}. */
export const POST_ITEM_QUERY_KEY = 'item';

/** Second part of the key of the query of the history of a post, after {@link POSTS_QUERY_KEY}. */
export const POST_HISTORY_QUERY_KEY = 'history';

/** Key of the query of the social accounts of the workspace. */
export const ACCOUNTS_QUERY_KEY = ['accounts'] as const;

/** Start of the keys of the hashtags of the team in the query cache, before their limit. */
export const HASHTAGS_QUERY_KEY = 'hashtags';

/** Start of the keys of the accounts to mention in the query cache, before their search. */
export const MENTIONS_QUERY_KEY = 'mentions';

/** Start of the keys of the statistics in the query cache, before their period. */
export const STATS_QUERY_KEY = 'stats';

/** Key of the library of media of the workspace in the query cache. */
export const MEDIA_QUERY_KEY = ['media'] as const;

/** Key of the query of the members of the workspace. */
export const MEMBERS_QUERY_KEY = ['members'] as const;

/** First part of the key of the query of an invitation, before the token of its link. */
export const INVITATION_QUERY_KEY = 'invitation';

/**
 * Statuses of the posts of the Drafts screen and of the count of the sidebar: the drafts, and the
 * posts that a review sent back to their author, who changes them there.
 */
export const DRAFT_STATUSES = ['draft', 'changes_requested'] as const;

/** Statuses of the posts that wait for the decision of an admin, listed on `/validation`. */
export const PENDING_REVIEW_STATUSES = ['pending_review'] as const;

/**
 * Statuses of the posts that their team may still change: a draft, or a post sent back by a
 * review, as `EDITABLE_STATUSES` of the API.
 */
export const EDITABLE_STATUSES: readonly PostStatus[] = ['draft', 'changes_requested'];
