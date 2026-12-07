import { DASHBOARD_PATH, RETURN_PATH_ORIGIN } from '../constants';
import type { LoginSearch } from '../types';
import { isGoogleSignInFailure } from './googleSignIn';

/**
 * Tells whether a value is a page of the app to go back to: a path from the root, with its
 * search and hash, that stays on the origin of the app. Anything that would leave it is refused,
 * such as "//evil.example" or "/\evil.example", which browsers read as another site, so that the
 * sign-in page never sends a user elsewhere.
 *
 * @param value Any value, such as a search parameter typed in the address bar.
 * @returns `true` for "/calendrier?vue=semaine", `false` for "https://evil.example".
 */
export function isReturnPath(value: unknown): value is string {
  const isRootPath = typeof value === 'string' && value.startsWith('/');
  if (!isRootPath) {
    return false;
  }
  try {
    return new URL(value, RETURN_PATH_ORIGIN).origin === RETURN_PATH_ORIGIN;
  } catch {
    return false;
  }
}

/**
 * Builds the search parameters of the sign-in page that bring the user back to a page once
 * signed in. The dashboard, where the sign-in leads anyway, and any value that is not a page of
 * the app are left out.
 *
 * @param returnPath Page the user asked for, such as the `href` of the router location.
 * @returns `{ retour: "/calendrier?vue=semaine" }`, or `{}`.
 * @example toLoginSearch('/brouillons') // { retour: '/brouillons' }
 */
export function toLoginSearch(returnPath: unknown): LoginSearch {
  const isOtherPage = isReturnPath(returnPath) && returnPath !== DASHBOARD_PATH;
  return isOtherPage ? { retour: returnPath } : {};
}

/**
 * Reads the search parameters of the sign-in page from the address, keeping only a page of the
 * app to go back to and a reason of a failed sign-in with Google that the API writes.
 *
 * The router merges the search parameters that a route validates over those of the address as
 * they came: a refused `retour` or `echec` would stay unless the result sets it, so both are
 * always there, `undefined` when missing or refused.
 *
 * @param search Search parameters of the address, as the router parses them.
 * @returns The page to open once signed in and the reason of the failure, each `undefined` when
 *   missing or refused.
 * @example parseLoginSearch({ retour: '/brouillons', echec: 'refus' }) // { retour: '/brouillons', echec: 'refus' }
 */
export function parseLoginSearch(search: Record<string, unknown>): LoginSearch {
  const { echec } = search;
  return {
    retour: toLoginSearch(search.retour).retour,
    echec: isGoogleSignInFailure(echec) ? echec : undefined,
  };
}
