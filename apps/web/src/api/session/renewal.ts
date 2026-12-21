import { refreshSession } from '../auth';
import type { SessionResponse } from '../types';
import { sessionStore } from './store';
import type { Session } from './types';
import { isSameAccount, isSessionRefused, runWithRenewalLock } from './utils';

/** Renewal on its way in this tab, which every caller shares until it settles. */
let pendingRenewal: Promise<Session | null> | undefined;

/**
 * Tells whether the API renewed the session of another account than the one of the tab: its open
 * session or, once that one expired, the expired session that the dialog offers to open again.
 * Every tab of the browser shares the cookie of the refresh token, so another tab may have signed
 * in with another account since. A tab without any session, as after a reload, takes the account
 * of the cookie, and a new role of the same account changes nothing here.
 *
 * @param response Session that the API answered for the cookie.
 * @returns Whether the tab holds a session of another user or of another workspace.
 */
function isAnotherAccount(response: SessionResponse): boolean {
  const { session, expiredSession } = sessionStore.getState();
  const sessionOfTab = session ?? expiredSession;
  if (!sessionOfTab) {
    return false;
  }
  return !isSameAccount({ session: response, otherSession: sessionOfTab });
}

/**
 * Asks the API for a new access token, under the renewal lock, and keeps the session it answers.
 * A refusal (401) ends the session: an open one becomes the expired session. A renewal never
 * opens in the tab the session of another account, another user or another workspace, that
 * another tab signed in with: the session of the tab then expires as on a refusal, so that no
 * request of its account leaves with the token of the other one.
 *
 * @returns The new session, or `null` when the API refused to renew it or renewed the session of
 *   another account.
 * @throws {TypeError} When the request cannot reach the API.
 * @throws {ApiError} When the API fails (5xx): the session may still be valid.
 */
async function requestRenewal(): Promise<Session | null> {
  try {
    const response = await refreshSession();
    if (isAnotherAccount(response)) {
      sessionStore.getState().expireSession();
      return null;
    }
    sessionStore.getState().openSession({ response });
    return sessionStore.getState().session;
  } catch (error) {
    if (!isSessionRefused(error)) {
      throw error;
    }
    sessionStore.getState().expireSession();
    return null;
  }
}

/**
 * Renews the session silently, one renewal at a time: the callers of this tab share the renewal
 * on its way, and the tabs of the app take turns through a Web Lock. The API takes each refresh
 * token once, and closes every session of the user when a replaced one comes back, so two
 * renewals must never send the same cookie.
 *
 * A renewal keeps the account of the tab: when the cookie belongs to another user or another
 * workspace, signed in from another tab, the session of the tab expires in place of opening that
 * one. Without any session in the tab, as after a reload, the session of the cookie opens,
 * whatever its account.
 *
 * @returns The new session, or `null` when the API refused to renew it or renewed the session of
 * another account (an open session then becomes the expired one).
 * @throws {TypeError} When the request cannot reach the API.
 * @throws {ApiError} When the API fails (5xx).
 */
export function renewSession(): Promise<Session | null> {
  pendingRenewal ??= runWithRenewalLock({ task: requestRenewal }).finally(() => {
    pendingRenewal = undefined;
  });
  return pendingRenewal;
}
