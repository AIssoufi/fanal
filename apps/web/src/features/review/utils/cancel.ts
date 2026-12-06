import { ApiError } from '../../../api/ApiError';
import { getProblemCode } from '../../../api/problems';
import { CANCEL_TEXTS } from '../constants/texts';
import type { CancelRefusal, ReviewVerdict } from '../types';

/** Problem code of the API when the decision of the admin can no longer be cancelled. */
const NOT_CANCELLABLE_CODE = 'decision-not-cancellable';

/**
 * Tells whether the API refused « Annuler ma décision » because the post moved since the
 * decision, as opposed to a lost connection or a server error.
 *
 * @param error Error of `cancelPostDecision`.
 * @returns `true` for 409 `decision-not-cancellable`.
 */
export function isDecisionNotCancellable(error: unknown): boolean {
  return error instanceof ApiError && getProblemCode(error) === NOT_CANCELLABLE_CODE;
}

/** Parameters of {@link getCancelRefusal}. */
export interface GetCancelRefusalParams {
  /** Decision that the admin tried to cancel. */
  verdict: ReviewVerdict;
  /** Planned date of the post, as the API answers it after the refusal. */
  scheduledAt?: string | null;
  /** Full name of the member who submitted the post, such as "Hugo Martin"; none when unknown. */
  submitterName?: string;
  /** Time of the display, in milliseconds since 1970. */
  now: number;
}

/**
 * Writes why a decision can no longer be cancelled, from the ReviewUndo mockup: the planned date
 * of an approved post passed, whether it went out or failed, or a post sent back was taken back by
 * the member who submitted it. Any other case, such as an approved post unscheduled then scheduled
 * again, or a name that is missing, tells that the post changed.
 *
 * @param params The decision, the post as it is now, who submitted it and the time.
 * @returns The sentence of the box, and whether the planned date passed.
 * @example getCancelRefusal({ verdict: 'approved', scheduledAt: '2026-12-10T08:30:00Z', now })
 * // { text: 'La date prévue de la publication est passée. Votre décision ne peut plus être
 * //   annulée.', isPastDate: true }
 */
export function getCancelRefusal({
  verdict,
  scheduledAt,
  submitterName,
  now,
}: GetCancelRefusalParams): CancelRefusal {
  const plannedAt = Date.parse(scheduledAt ?? '');
  const isDatePassed = Number.isFinite(plannedAt) && Number.isFinite(now) && plannedAt <= now;
  const isPastDate = verdict === 'approved' && isDatePassed;
  if (isPastDate) {
    return { text: `${CANCEL_TEXTS.pastDate} ${CANCEL_TEXTS.final}`, isPastDate };
  }
  const name = submitterName?.trim() ?? '';
  const isTakenBack = verdict === 'changes_requested' && name !== '';
  const cause = isTakenBack ? `${name} ${CANCEL_TEXTS.takenBack}` : CANCEL_TEXTS.changed;
  return { text: `${cause} ${CANCEL_TEXTS.final}`, isPastDate: false };
}
