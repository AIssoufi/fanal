import { useStore } from 'zustand';

import { sessionStore } from '../../api/session/store';
import type { AccountResponse } from '../../api/types';
import { isReviewRequired } from './utils';

/** Parameters of {@link useRequiresReview}. */
export interface UseRequiresReviewParams {
  /** Accounts of the post; none by default, which tells about the member alone. */
  accounts?: readonly AccountResponse[];
  /**
   * Whether a review sent the post back with changes to make: it goes back to one.
   *
   * @default false
   */
  isSentBack?: boolean;
}

/**
 * Tells whether a post of the signed-in user goes through a review, as the API decides it: an
 * editor whom an admin ticked « validation requise » (`workspace.requires_review` of the
 * session), an editor who posts on an account whose settings ask a review of the editors, and an
 * editor whose post a review sent back submit the post to the admins instead of scheduling it.
 *
 * The workspace of an expired session still counts, so that the editor under the session expired
 * dialog keeps its button.
 *
 * @param params The accounts of the post and whether a review sent it back; none by default.
 * @returns Whether the user submits the post; `false` without a session, or for a flag that is
 *   not `true`.
 */
export function useRequiresReview({ accounts, isSentBack }: UseRequiresReviewParams = {}): boolean {
  const workspace = useStore(
    sessionStore,
    (state) => (state.session ?? state.expiredSession)?.workspace,
  );
  return isReviewRequired({
    role: workspace?.role,
    requiresReview: workspace?.requires_review,
    accounts,
    isSentBack,
  });
}
