import { createStore } from 'zustand/vanilla';

import type { SessionResponse } from '../types';
import type { Session } from './types';
import { toSession } from './utils';

/** Parameters of `openSession` of {@link SessionState}. */
export interface OpenSessionParams {
  /** Session that the API answered to a sign-in, a sign-up or a renewal. */
  response: SessionResponse;
  /**
   * Current time, in milliseconds since 1970.
   *
   * @default Date.now()
   */
  now?: number;
}

/** State of the session store. */
export interface SessionState {
  /** Session of the signed-in user, or `null` when nobody is signed in on this tab. */
  session: Session | null;
  /** Keeps the session that the API answered, in place of the one before. */
  openSession: (params: OpenSessionParams) => void;
  /** Forgets the session, once the API refused to renew it. */
  closeSession: () => void;
}

/**
 * Session of the signed-in user, in memory only: a reload forgets the access token, and the
 * next request renews the session from the cookie of the refresh token. The client of the API
 * reads it outside React (`sessionStore.getState()`); screens subscribe to it with `useStore`.
 */
export const sessionStore = createStore<SessionState>()((set) => ({
  session: null,
  openSession: ({ response, now = Date.now() }) => {
    set({ session: toSession({ response, now }) });
  },
  closeSession: () => {
    set({ session: null });
  },
}));
