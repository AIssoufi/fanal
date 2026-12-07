import { GOOGLE_SIGN_IN_FAILURES } from '../constants';
import type { GoogleSignInFailure } from '../types';

/**
 * Tells whether a value is a reason of a failed sign-in with Google that the API writes.
 *
 * @param value Value of `?echec=` of the sign-in page, of any type.
 * @returns Whether it is one of {@link GOOGLE_SIGN_IN_FAILURES}, as written, in lowercase.
 * @example isGoogleSignInFailure('compte-inconnu') // true
 */
export function isGoogleSignInFailure(value: unknown): value is GoogleSignInFailure {
  return GOOGLE_SIGN_IN_FAILURES.some((failure) => failure === value);
}
