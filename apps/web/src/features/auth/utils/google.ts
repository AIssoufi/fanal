import { ApiError } from '../../../api/ApiError';
import { getProblemCode } from '../../../api/problems';
import { AUTH_PROBLEM_CODES } from '../constants/problems';
import type { GoogleSignInError } from '../types';

/** Lowest status of a failure of the API itself rather than of the request. */
const SERVER_ERROR_MIN_STATUS = 500;

/**
 * Tells why a sign-in with Google did not start, to pick the message under its button.
 *
 * @param error Error of `startGoogleSignIn`, of any kind.
 * @returns `indisponible` for a 503 `google-sign-in-unavailable`, `unreachable` for a lost
 *   network or another failure of the API (5xx), and `erreur` for any other refusal.
 * @example getGoogleStartError(new TypeError('Failed to fetch')) // "unreachable"
 */
export function getGoogleStartError(error: unknown): GoogleSignInError {
  if (!(error instanceof ApiError)) {
    return 'unreachable';
  }
  if (getProblemCode(error) === AUTH_PROBLEM_CODES.googleSignInUnavailable) {
    return 'indisponible';
  }
  const isServerFailure = error.status >= SERVER_ERROR_MIN_STATUS;
  return isServerFailure ? 'unreachable' : 'erreur';
}
