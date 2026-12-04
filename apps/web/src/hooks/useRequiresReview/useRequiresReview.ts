import { useStore } from 'zustand';

import { sessionStore } from '../../api/session/store';

/**
 * Tells whether the posts of the signed-in user go through a review: an editor whom an admin
 * ticked « validation requise » submits a post to the admins instead of scheduling it, as the
 * API asks (`workspace.requires_review` of the session).
 *
 * The flag of an expired session still counts, so that the editor under the session expired
 * dialog keeps its button.
 *
 * @returns Whether the user submits their posts; `false` without a session, or for any value
 *   other than `true`.
 */
export function useRequiresReview(): boolean {
  const requiresReview = useStore(
    sessionStore,
    (state) => (state.session ?? state.expiredSession)?.workspace.requires_review,
  );
  return requiresReview === true;
}
