import { useStore } from 'zustand';

import { sessionStore } from '../../api/session/store';
import { REVIEWER_ROLES } from './constants';

/**
 * Tells whether the signed-in user decides on the posts that wait for a review: approve them or
 * ask for changes. Only admins may; the API refuses the others with a 403.
 *
 * The role of an expired session still counts, so that the screen under the session expired
 * dialog keeps its decision.
 *
 * @returns Whether the role of the session lets the user review posts; `false` without a session.
 */
export function useCanReviewPosts(): boolean {
  const role = useStore(
    sessionStore,
    (state) => (state.session ?? state.expiredSession)?.workspace.role,
  );
  return role !== undefined && REVIEWER_ROLES.has(role);
}
