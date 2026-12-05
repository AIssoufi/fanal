import { ApiError } from '../../../api/ApiError';
import { getProblemCode } from '../../../api/problems';
import { CANCEL_TEXTS } from '../constants/texts';
import type { CancelRefusal, ReviewVerdict } from '../types';
import { formatPlannedOn } from './dates';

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
  /** IANA time zone of the user. */
  timeZone: string;
  /** Time of the display, in milliseconds since 1970. */
  now: number;
}

/**
 * Writes why a decision can no longer be cancelled, from the ReviewUndo mockup: an approved post
 * whose date passed went out, a post sent back was taken back by the member who submitted it. Any
 * other case, such as an approved post unscheduled then scheduled again, or a name that is
 * missing, tells that the post changed.
 *
 * @param params The decision, the post as it is now, who submitted it and the time.
 * @returns The sentence of the box, and whether the post went out.
 * @example getCancelRefusal({ verdict: 'approved', scheduledAt, timeZone: 'Europe/Paris', now })
 * // { text: 'La publication est partie le jeudi 10 décembre à 09 h 30. Votre décision ne peut
 * //   plus être annulée.', isSent: true }
 */
export function getCancelRefusal({
  verdict,
  scheduledAt,
  submitterName,
  timeZone,
  now,
}: GetCancelRefusalParams): CancelRefusal {
  const plannedAt = Date.parse(scheduledAt ?? '');
  const isDatePassed = Number.isFinite(plannedAt) && plannedAt <= now;
  const sentOn = formatPlannedOn({ value: scheduledAt, timeZone, now });
  const isSent = verdict === 'approved' && isDatePassed && sentOn !== undefined;
  if (isSent) {
    return { text: `${CANCEL_TEXTS.sent} ${sentOn}. ${CANCEL_TEXTS.final}`, isSent };
  }
  const name = submitterName?.trim() ?? '';
  const isTakenBack = verdict === 'changes_requested' && name !== '';
  const cause = isTakenBack ? `${name} ${CANCEL_TEXTS.takenBack}` : CANCEL_TEXTS.changed;
  return { text: `${cause} ${CANCEL_TEXTS.final}`, isSent: false };
}
