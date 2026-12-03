/**
 * Time before the access token expires at which a request renews it first, in milliseconds, so
 * that no request leaves with a token that expires on the way.
 */
export const RENEWAL_MARGIN_MS = 60_000;

/**
 * Name of the Web Lock that the tabs of the app share while one renews the session: the API
 * takes a refresh token once, and a replaced token that comes back closes every session.
 */
export const RENEWAL_LOCK_NAME = 'fanal-session-renewal';

/** Milliseconds in a second, to turn the `expires_in` of the API into a date. */
export const MS_PER_SECOND = 1000;

/** Header that carries the access token. */
export const AUTHORIZATION_HEADER = 'Authorization';

/** Scheme of the access token in {@link AUTHORIZATION_HEADER}, followed by the token. */
export const BEARER_SCHEME = 'Bearer';

/** Status of a request whose access token is missing, expired or refused. */
export const UNAUTHORIZED_STATUS = 401;
