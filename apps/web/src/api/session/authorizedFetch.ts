import { UNAUTHORIZED_STATUS } from './constants';
import { renewSession } from './renewal';
import { sessionStore } from './store';
import type { Session, UsableSession } from './types';
import { isRenewalDue, withAccessToken } from './utils';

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
 * the meantime, or else a renewal of its own.
 *
 * @param usedSession Session the refused request carried, or `null` when it had none.
 * @returns The session to try again with, or `null` when the API refused to renew it.
 */
async function getSessionAfterRefusal(usedSession: Session | null): Promise<Session | null> {
  const { session } = sessionStore.getState();
  const hasNewerSession = session !== null && session.accessToken !== usedSession?.accessToken;
  return hasNewerSession ? session : renewSession();
}

/**
 * Sends a request of the app with the access token of the session, renewing it silently:
 *
 * - before the request, when the token is missing from a session or expires within a minute;
 * - after a 401, once, then the request leaves again from a copy taken before it was sent, body
 *   included. Without a session in memory, as after a reload, this restores it from the cookie.
 *
 * A request renews the session once at most. When the API refuses the renewal, the session
 * expires and the 401 comes back to the caller.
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
