import type { PostEventResponse } from '../../../api/types';
import { REVIEW_TEXTS } from '../constants/review';
import { PHONE_SCHEDULE_LABELS, PRIMARY_LABELS } from '../constants/texts';
import type { ComposeMode } from '../store/types';

/** Parameters of {@link getAllowedMode} and {@link getPrimaryLabel}. */
export interface ReviewModeParams {
  /** Mode chosen in "Programmation". */
  mode: ComposeMode;
  /** Whether the posts of the user go through a review. */
  requiresReview: boolean;
}

/**
 * Gives the mode that the user may use: an editor whose posts go through a review cannot publish
 * now, so "Publier maintenant", chosen before, becomes "Programmer".
 *
 * @param params The mode chosen and whether the posts of the user go through a review.
 * @returns The mode to show and to run.
 *
 * @example
 * getAllowedMode({ mode: 'now', requiresReview: true }); // 'schedule'
 */
export function getAllowedMode({ mode, requiresReview }: ReviewModeParams): ComposeMode {
  const isPublishingNowRefused = requiresReview && mode === 'now';
  return isPublishingNowRefused ? 'schedule' : mode;
}

/**
 * Gives the label of the primary button: that of the mode, or "Soumettre pour validation" when
 * the post of an editor whose posts go through a review would go out.
 *
 * @param params The mode chosen and whether the posts of the user go through a review.
 * @returns The label of the button.
 *
 * @example
 * getPrimaryLabel({ mode: 'schedule', requiresReview: true }); // 'Soumettre pour validation'
 */
export function getPrimaryLabel({ mode, requiresReview }: ReviewModeParams): string {
  const allowed = getAllowedMode({ mode, requiresReview });
  const isSubmission = requiresReview && allowed !== 'draft';
  return isSubmission ? REVIEW_TEXTS.submit : PRIMARY_LABELS[allowed];
}

/**
 * Gives the sentence under « Soumettre pour validation », which tells that an admin reads the
 * post first (`docs/maquettes/decisions-6-decembre.md`, « Validation »).
 *
 * @param params The mode chosen and whether the posts of the user go through a review.
 * @returns « Un administrateur relira cette publication avant son envoi. » when the primary
 *   button submits the post, `undefined` otherwise.
 */
export function getSubmissionNote({ mode, requiresReview }: ReviewModeParams): string | undefined {
  const isSubmission = getPrimaryLabel({ mode, requiresReview }) === REVIEW_TEXTS.submit;
  return isSubmission ? REVIEW_TEXTS.submitNote : undefined;
}

/** Parameters of {@link getPhonePrimaryLabel}. */
export interface PhonePrimaryLabelParams extends ReviewModeParams {
  /** Number of accounts the post goes out on. */
  accountCount: number;
}

/**
 * Labels the primary button of a phone, at the bottom of the editor: « Programmer » tells the
 * number of accounts there, as the MobileCompose mockup does; the other labels stay those of
 * {@link getPrimaryLabel}, as does « Programmer » without an account.
 *
 * @returns The label of the button.
 * @example
 * getPhonePrimaryLabel({ mode: 'schedule', requiresReview: false, accountCount: 3 });
 * // 'Programmer sur 3 comptes'
 */
export function getPhonePrimaryLabel({
  mode,
  requiresReview,
  accountCount,
}: PhonePrimaryLabelParams): string {
  const label = getPrimaryLabel({ mode, requiresReview });
  const isScheduling = label === PRIMARY_LABELS.schedule;
  const hasAccounts = Number.isInteger(accountCount) && accountCount > 0;
  if (!isScheduling || !hasAccounts) {
    return label;
  }
  const noun = accountCount === 1 ? PHONE_SCHEDULE_LABELS.one : PHONE_SCHEDULE_LABELS.many;
  return `${PHONE_SCHEDULE_LABELS.start} ${String(accountCount)} ${noun}`;
}

/**
 * Finds the request of changes that sent a post back: the latest event of its history, when it
 * is one.
 *
 * @param items History of the post, the latest event first, as the API answers it.
 * @returns The request of changes, or `null` when the latest event is another one or the
 *   history is empty or missing.
 */
export function findRequestedChanges(
  items: readonly PostEventResponse[] | undefined,
): PostEventResponse | null {
  const latest = items?.[0];
  return latest?.kind === 'changes_requested' ? latest : null;
}

/**
 * Writes the title of the banner of a request of changes, which names the admin, as the
 * ScreenTexts mockup does.
 *
 * @param event Request of changes, from the history of the post.
 * @returns « Modifications demandées par Camille Roux », or « … par un administrateur » when the
 *   admin deleted their account.
 *
 * @example
 * formatRequestedChangesTitle({ kind: 'changes_requested', member: null, at: '', comment: null });
 * // 'Modifications demandées par un administrateur'
 */
export function formatRequestedChangesTitle(event: PostEventResponse): string {
  const name = event.member?.name.trim() ?? '';
  const reviewer = name === '' ? REVIEW_TEXTS.someAdmin : name;
  return `${REVIEW_TEXTS.changesRequestedBy} ${reviewer}`;
}

/**
 * Reads the comment of a request of changes, to quote it as it was written.
 *
 * @param event Request of changes, from the history of the post.
 * @returns The comment without its outer blanks, with its lines, or `undefined` when it is blank
 *   or missing.
 */
export function readRequestedChangesComment(event: PostEventResponse): string | undefined {
  const comment = event.comment?.trim() ?? '';
  return comment === '' ? undefined : comment;
}
