import { useStore } from 'zustand';

import { sessionStore } from '../../api/session/store';

/**
 * Tells whether a session is open, so that the reads of a page wait while there is none: after
 * the session expired, a read without an access token would only send the API a renewal that it
 * refuses again. The reads leave once the user signs in again.
 *
 * @returns Whether the session store holds an open session.
 */
export function useHasSession(): boolean {
  return useStore(sessionStore, (state) => state.session !== null);
}
