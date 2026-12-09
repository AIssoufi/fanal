import { createStore } from 'zustand/vanilla';

import type { SessionResponse } from '../types';
import type { ExpiredSession, Session } from './types';
import { toSession } from './utils';

/** Parameters of `openSession` of {@link SessionState}. */
export interface OpenSessionParams {
  /** Session that the API answered to a sign-in, a sign-up or a renewal. */
  response: SessionResponse;
  /**
   * Whether the user chose to stay signed in on this computer. Left out, as for a renewal, the
   * choice of the session before stays, or `false` when there was none.
   */
  remember?: boolean;
  /**
   * Current time, in milliseconds since 1970.
   *
   * @default Date.now()
   */
  now?: number;
}

/** Parameters of `updateUser` of {@link SessionState}: the values that changed. */
export interface UpdateUserParams {
  /** New name of the user, as the API stored it; left out, the name stays. */
  name?: string;
  /** New address of the user, as the API stored it; left out, the address stays. */
  email?: string;
  /**
   * Whether the user has a password now, as once they chose their first one; left out, it stays.
   */
  hasPassword?: boolean;
}

/** State of the session store. */
export interface SessionState {
  /** Session of the signed-in user, or `null` when nobody is signed in on this tab. */
  session: Session | null;
  /**
   * Session that the API refused to renew while the user was working, which the session
   * expired dialog offers to open again; `null` otherwise.
   */
  expiredSession: ExpiredSession | null;
  /** Keeps the session that the API answered, in place of the one before or the expired one. */
  openSession: (params: OpenSessionParams) => void;
  /**
   * Ends the session once the API refused to renew it. A session that was open becomes the
   * expired one, so that the user can sign in again where they were; without one, as when the
   * app starts, nothing expires.
   */
  expireSession: () => void;
  /**
   * Gives the user of the open session the name or the address they just saved in their profile,
   * so that the navigation shows them. Without an open session, nothing changes.
   */
  updateUser: (params: UpdateUserParams) => void;
  /** Forgets the session and the expired one, as when the user changes account. */
  closeSession: () => void;
}

/**
 * Session of the signed-in user, in memory only: a reload forgets the access token, and the
 * next request renews the session from the cookie of the refresh token. The client of the API
 * reads it outside React (`sessionStore.getState()`); screens subscribe to it with `useStore`.
 */
export const sessionStore = createStore<SessionState>()((set, get) => ({
  session: null,
  expiredSession: null,
  openSession: ({ response, remember, now = Date.now() }) => {
    const keptChoice = get().session?.remember ?? false;
    set({
      session: toSession({ response, now, remember: remember ?? keptChoice }),
      expiredSession: null,
    });
  },
  expireSession: () => {
    const { session } = get();
    if (!session) {
      return;
    }
    const { user, workspace, remember } = session;
    set({ session: null, expiredSession: { user, workspace, remember } });
  },
  updateUser: ({ name, email, hasPassword }) => {
    const { session } = get();
    if (!session) {
      return;
    }
    const user = {
      ...session.user,
      ...(name !== undefined && { name }),
      ...(email !== undefined && { email }),
      ...(hasPassword !== undefined && { has_password: hasPassword }),
    };
    set({ session: { ...session, user } });
  },
  closeSession: () => {
    set({ session: null, expiredSession: null });
  },
}));
