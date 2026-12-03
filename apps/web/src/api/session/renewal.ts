import { refreshSession } from '../auth';
import { sessionStore } from './store';
import type { Session } from './types';
import { isSessionRefused, runWithRenewalLock } from './utils';

/** Renewal on its way in this tab, which every caller shares until it settles. */
let pendingRenewal: Promise<Session | null> | undefined;

/**
 * Asks the API for a new access token, under the renewal lock, and keeps the session it answers.
 * A refusal (401) ends the session: an open one becomes the expired session.
 *
 * @returns The new session, or `null` when the API refused to renew it.
 * @throws {TypeError} When the request cannot reach the API.
 * @throws {ApiError} When the API fails (5xx): the session may still be valid.
 */
async function requestRenewal(): Promise<Session | null> {
  try {
    const response = await refreshSession();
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
 * @returns The new session, or `null` when the API refused to renew it (an open session then
 * becomes the expired one).
 * @throws {TypeError} When the request cannot reach the API.
 * @throws {ApiError} When the API fails (5xx).
 */
export function renewSession(): Promise<Session | null> {
  pendingRenewal ??= runWithRenewalLock({ task: requestRenewal }).finally(() => {
    pendingRenewal = undefined;
  });
  return pendingRenewal;
}
