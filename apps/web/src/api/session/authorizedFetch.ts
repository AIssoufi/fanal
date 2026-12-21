import { UNAUTHORIZED_STATUS } from './constants';
import { renewSession } from './renewal';
import { sessionStore } from './store';
import type { Session, UsableSession } from './types';
import { isRenewalDue, isRoleRefused, isSameAccount, withAccessToken } from './utils';

/**
 * Gives the session that a request leaves with, renewed first when its access token expires
 * soon.
 *
 * @returns The session, `null` when there is none, and whether it was just renewed.
 */
async function getUsableSession(): Promise<UsableSession> {
  const { session } = sessionStore.getState();
  const mustRenewFirst = session !== null && isRenewalDue({ session, now: Date.now() });
  if (!mustRenewFirst) {
    return { session, hasRenewed: false };
  }
  return { session: await renewSession(), hasRenewed: true };
}

/**
 * Gives the session to send a refused request again with: the one another request renewed in
 * the meantime, or else a renewal of its own. A request that carried a session leaves again only
 * with a session of the same account, the same user in the same workspace: after a sign-out and
 * another sign-in, it would otherwise read or write in the workspace of someone else. When the
 * store already holds another account, nothing is renewed, since the cookie of the browser no
 * longer belongs to the refused account.
 *
 * @param usedSession Session the refused request carried, or `null` when it had none, as after a
 *   reload: any session then serves.
 * @returns The session to try again with, or `null` when the API refused to renew it or when the
 *   session belongs to another account.
 */
async function getSessionAfterRefusal(usedSession: Session | null): Promise<Session | null> {
  const { session } = sessionStore.getState();
  const hasNewerSession = session !== null && session.accessToken !== usedSession?.accessToken;
  const nextSession = hasNewerSession ? session : await renewSession();
  if (!usedSession) {
    return nextSession;
  }
  return isSameAccount({ session: nextSession, otherSession: usedSession }) ? nextSession : null;
}

/**
 * Renews the session after the API refused the role it holds, so that the app follows the role
 * that an admin gave since: a viewer then meets the access denied screen in place of the editor.
 * A renewal that fails changes nothing more, since the refused request goes back to its caller.
 * When the cookie belongs to another account, the session of the tab expires instead of taking
 * that one (`renewSession`).
 */
async function followRoleChange(): Promise<void> {
  await renewSession().catch(() => undefined);
}

/**
 * Sends a request of the app with the access token of the session, renewing it silently:
 *
 * - before the request, when the token is missing from a session or expires within a minute;
 * - after a 401, once, then the request leaves again from a copy taken before it was sent, body
 *   included. Without a session in memory, as after a reload, this restores it from the cookie.
 *   A request sent with a session leaves again only with a session of the same user in the same
 *   workspace, the one another request renewed meanwhile or its own renewal: when another account
 *   signed in since, its 401 comes back to the caller, and the tab keeps the session of that one;
 * - after a 403 `role-not-allowed`, when the session was not renewed just before: the new session
 *   brings the role that an admin gave since. The request does not leave again, and its 403 comes
 *   back to the caller.
 *
 * A request renews the session once at most. When the API refuses the renewal, the session
 * expires and the 401 comes back to the caller. So it does when the cookie belongs to another
 * user or another workspace, signed in from another tab: a renewal never opens that session in
 * the tab, whatever its path, so a request renewed before it leaves goes without a token, and no
 * request of the account of the tab reaches the workspace of the other one. A tab without any
 * session, as after a reload, takes the account of the cookie.
 *
 * @param request Request built by the client of the API.
 * @returns The response of the API.
 * @throws {TypeError} When the request or its renewal cannot reach the API.
 * @throws {ApiError} When the renewal fails on a server error (5xx).
 */
export async function authorizedFetch(request: Request): Promise<Response> {
  const retryRequest = request.clone();
  const { session, hasRenewed } = await getUsableSession();
  const response = await fetch(withAccessToken({ request, session }));
  const mustFollowRole = !hasRenewed && (await isRoleRefused(response));
  if (mustFollowRole) {
    await followRoleChange();
    return response;
  }
  const isRefused = response.status === UNAUTHORIZED_STATUS;
  if (!isRefused || hasRenewed) {
    return response;
  }
  const nextSession = await getSessionAfterRefusal(session);
  if (!nextSession) {
    return response;
  }
  return fetch(withAccessToken({ request: retryRequest, session: nextSession }));
}
