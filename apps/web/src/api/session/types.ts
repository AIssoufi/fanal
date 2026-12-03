import type { SessionResponse } from '../types';

/** Session of the signed-in user, kept in memory only, never in the storage of the browser. */
export interface Session {
  /** JWT sent in `Authorization: Bearer`. */
  accessToken: string;
  /** When the access token expires, in milliseconds since 1970 (`Date.now()`). */
  expiresAt: number;
  /** User of the session. */
  user: SessionResponse['user'];
  /** Workspace that the session opened on, with the role of the user there. */
  workspace: SessionResponse['workspace'];
  /**
   * Whether the user chose to stay signed in on this computer, when this tab saw them sign in;
   * `false` when it does not know, as after a reload, which the API never tells.
   */
  remember: boolean;
}

/**
 * Session that the API refused to renew while the user was working: the session expired dialog
 * signs the same user in again from it.
 */
export interface ExpiredSession {
  /** User of the session, whose address the dialog shows and sends. */
  user: SessionResponse['user'];
  /** Workspace of the session, which the navigation keeps showing under the dialog. */
  workspace: SessionResponse['workspace'];
  /** Whether the user chose to stay signed in, sent again with their password. */
  remember: boolean;
}

/** What a request of the app is sent with. */
export interface UsableSession {
  /** Session whose token the request carries, or `null` when there is none. */
  session: Session | null;
  /** Whether this request already renewed the session, so that it does not renew it again. */
  hasRenewed: boolean;
}
