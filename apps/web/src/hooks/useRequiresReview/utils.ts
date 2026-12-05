import type { AccountResponse } from '../../api/types';
import { REVIEWED_ROLE } from './constants';

/** Parameters of {@link isReviewRequired}. */
export interface IsReviewRequiredParams {
  /** Role of the user in the workspace, as the session gives it. */
  role?: unknown;
  /** Whether all the posts of the user go through a review, as the session gives it. */
  requiresReview?: unknown;
  /** Accounts of the post; none by default. */
  accounts?: readonly AccountResponse[];
  /**
   * Whether a review sent the post back with changes to make.
   *
   * @default false
   */
  isSentBack?: boolean;
}

/**
 * Tells whether the settings of an account ask a review of the posts of the editors on it.
 *
 * @param account Account of the post, whose settings may be missing in a bad answer.
 * @returns `true` only for a flag that is `true`.
 */
function asksEditorsReview(account: AccountResponse): boolean {
  const settings: unknown = account.settings;
  const isObject = typeof settings === 'object' && settings !== null;
  return isObject && 'requires_review' in settings && settings.requires_review === true;
}

/**
 * Tells whether a post of the user goes through a review, as the API decides it: when all the
 * posts of the member do, or when the member is an editor and one of the accounts of the post
 * asks a review of the editors in its settings, or a review sent the post back, whatever its
 * accounts are now.
 *
 * @param params The role and the flag of the session, the accounts of the post and whether a
 *   review sent it back.
 * @returns Whether the user submits the post; `false` for a flag that is not `true`.
 * @example isReviewRequired({ role: 'editor', requiresReview: false, accounts: [facebook] })
 * // true when the settings of `facebook` ask a review
 */
export function isReviewRequired({
  role,
  requiresReview,
  accounts = [],
  isSentBack = false,
}: IsReviewRequiredParams): boolean {
  if (requiresReview === true) {
    return true;
  }
  const isEditor = role === REVIEWED_ROLE;
  if (!isEditor) {
    return false;
  }
  return isSentBack || accounts.some(asksEditorsReview);
}
