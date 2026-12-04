import { redirect } from '@tanstack/react-router';

import { renewSession } from '../../api/session/renewal';
import { sessionStore } from '../../api/session/store';
import { isRenewalDue } from '../../api/session/utils';
import { toLoginSearch } from './returnPath';

/** Parameters of {@link requireSession}. */
export interface RequireSessionParams {
  /** Page the user asked for: its path, search and hash, such as "/calendrier?vue=semaine". */
  href: string;
}

/**
 * Tells whether the tab holds what a signed-in page needs: a session whose access token does not
 * expire soon, or an expired session, which the session expired dialog shows over the page.
 *
 * @returns Whether the page can open without asking the API.
 */
function hasSessionToShow(): boolean {
  const { session, expiredSession } = sessionStore.getState();
  const hasFreshSession = session !== null && !isRenewalDue({ session, now: Date.now() });
  return hasFreshSession || expiredSession !== null;
}

/**
 * Guards the pages of a signed-in user, before each of them opens. Without a session in memory,
 * as after a reload, it restores the one of the cookie; with a session whose token expires soon,
 * it renews it. Then:
 *
 * - when the API refuses to restore a session, the sign-in page opens instead, with the page
 *   asked for in its `retour` parameter;
 * - when it refuses to renew the session of a user who was working, the page opens, under the
 *   session expired dialog;
 * - when the API cannot be reached or fails (5xx), a session in memory stays, and the next
 *   request renews it; without one, the error reaches the server error page.
 *
 * @param params The page asked for.
 * @returns Once the page can open.
 * @throws {Redirect} To the sign-in page, when nobody is signed in.
 * @throws {TypeError} Without a session in memory, when the API cannot be reached.
 * @throws {ApiError} Without a session in memory, when the API fails (5xx).
 */
export async function requireSession({ href }: RequireSessionParams): Promise<void> {
  if (hasSessionToShow()) {
    return;
  }
  const hadSession = sessionStore.getState().session !== null;
  try {
    await renewSession();
  } catch (error) {
    if (hadSession) {
      return;
    }
    throw error;
  }
  const { session, expiredSession } = sessionStore.getState();
  const isSignedOut = session === null && expiredSession === null;
  if (isSignedOut) {
    throw redirect({ to: '/connexion', search: toLoginSearch(href), replace: true });
  }
}
