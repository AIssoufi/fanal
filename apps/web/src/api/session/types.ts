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
}

/** What a request of the app is sent with. */
export interface UsableSession {
  /** Session whose token the request carries, or `null` when there is none. */
  session: Session | null;
  /** Whether this request already renewed the session, so that it does not renew it again. */
  hasRenewed: boolean;
}
