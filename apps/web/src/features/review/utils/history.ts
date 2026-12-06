import type { PostEventResponse, PostResponse } from '../../../api/types';
import { EVENT_TEXTS, REVIEW_TEXTS } from '../constants/texts';
import type { ReviewVerdict } from '../types';
import { formatEventAt, formatPlannedOn, formatSubmittedAt } from './dates';

/**
 * Finds the latest submission of a post, the one an admin decides on.
 *
 * @param items History of the post, the latest event first, as the API answers it.
 * @returns The latest `submitted` event, or `undefined` without one.
 */
export function findSubmission(
  items: readonly PostEventResponse[] | undefined,
): PostEventResponse | undefined {
  return items?.find(({ kind }) => kind === 'submitted');
}

/** Parameters of {@link getCancellableVerdict}. */
export interface GetCancellableVerdictParams {
  /** History of the post, the latest event first, as the API answers it. */
  items: readonly PostEventResponse[] | undefined;
  /** Whether the admin connected may cancel the last decision, `can_cancel_decision`. */
  canCancel: boolean | undefined;
  /** State of the post: a post that waits again for a review has no decision to show. */
  status: PostResponse['status'] | undefined;
}

/**
 * Gives the decision that the admin connected may still cancel, so that the Review screen shows
 * it with « Annuler ma décision » each time it opens, not only right after the decision: the
 * latest event of the history, when the API allows the cancellation and the post did not go back
 * to its review meanwhile.
 *
 * @param params The history, what the API allows and the state of the post.
 * @returns The verdict of that decision, or `undefined` when none can be cancelled.
 * @example getCancellableVerdict({ items, canCancel: true, status: 'scheduled' }) // 'approved'
 */
export function getCancellableVerdict({
  items,
  canCancel,
  status,
}: GetCancellableVerdictParams): ReviewVerdict | undefined {
  const latest = items?.[0];
  const isWaitingAgain = status === 'pending_review';
  if (canCancel !== true || isWaitingAgain || latest === undefined) {
    return undefined;
  }
  return isReviewVerdict(latest.kind) ? latest.kind : undefined;
}

/**
 * Tells whether an event of the history is a decision of an admin.
 *
 * @param kind Kind of the event.
 * @returns Whether it approved the post or asked for changes.
 */
function isReviewVerdict(kind: PostEventResponse['kind']): kind is ReviewVerdict {
  return kind === 'approved' || kind === 'changes_requested';
}

/** Parameters of {@link getSubmitterName}. */
export interface GetSubmitterNameParams {
  /** History of the post, the latest event first. */
  items: readonly PostEventResponse[] | undefined;
  /** Author of the post, none when they deleted their account. */
  author: PostResponse['author'] | undefined;
}

/**
 * Gives the name of the member whom a decision goes to, as the API picks them for its e-mail: who
 * submitted the post last, or its author when no submission was kept.
 *
 * @param params The history and the author of the post.
 * @returns The full name, or `undefined` for a member who deleted their account or a blank name.
 */
export function getSubmitterName({ items, author }: GetSubmitterNameParams): string | undefined {
  const submission = findSubmission(items);
  const member = submission ? submission.member : author;
  const name = member?.name.trim() ?? '';
  return name === '' ? undefined : name;
}

/** Parameters of {@link formatSubmissionLine}. */
export interface FormatSubmissionLineParams {
  /** Latest submission of the post, none when no submission was kept. */
  submission: PostEventResponse | undefined;
  /** Planned date of the post, from the API. */
  scheduledAt: string | null | undefined;
  /** IANA time zone of the user. */
  timeZone: string;
  /** Time of the display, in milliseconds since 1970. */
  now: number;
}

/**
 * Writes the line under the title of the Review mockup: who submitted the post and when, then
 * when it goes out. A part it lacks is left out, and so is the name of a member who deleted their
 * account.
 *
 * @param params The submission, the planned date, the time zone and the time of the display.
 * @returns "Soumise par Hugo Martin hier à 17 h 42 · prévue le jeudi 10 décembre à 09 h 30", or
 *   an empty text without a submission nor a date.
 */
export function formatSubmissionLine({
  submission,
  scheduledAt,
  timeZone,
  now,
}: FormatSubmissionLineParams): string {
  const submittedAt = formatSubmittedAt({ value: submission?.at, timeZone, now });
  const plannedOn = formatPlannedOn({ value: scheduledAt, timeZone, now });
  const name = submission?.member?.name.trim() ?? '';
  const by = name === '' ? REVIEW_TEXTS.submitted : `${REVIEW_TEXTS.submittedBy} ${name}`;
  const parts = [
    submittedAt && `${by} ${submittedAt}`,
    plannedOn && `${REVIEW_TEXTS.planned} ${plannedOn}`,
  ].filter((part) => part !== undefined && part !== '');
  const line = parts.join(' · ');
  return line.charAt(0).toUpperCase() + line.slice(1);
}

/** An event of the history, as the Review mockup writes it. */
export interface HistoryLine {
  /** Who did it, such as "Hugo Martin", or « Un ancien membre » for a deleted account. */
  who: string;
  /** What they did, such as « a soumis la publication ». */
  what: string;
  /** When, such as « hier 17 h 42 »; empty for a date that cannot be read. */
  when: string;
}

/** Parameters of {@link toHistoryLine}. */
export interface ToHistoryLineParams {
  /** Event of the history. */
  event: PostEventResponse;
  /** IANA time zone of the user. */
  timeZone: string;
  /** Time of the display, in milliseconds since 1970. */
  now: number;
}

/**
 * Writes an event of the history of a post.
 *
 * @param params The event, the time zone and the time of the display.
 * @returns Who, what and when; an unknown kind of event says nothing of what was done.
 */
export function toHistoryLine({ event, timeZone, now }: ToHistoryLineParams): HistoryLine {
  const name = event.member?.name.trim() ?? '';
  const isKnownKind = Object.hasOwn(EVENT_TEXTS, event.kind);
  return {
    who: name === '' ? REVIEW_TEXTS.formerMember : name,
    what: isKnownKind ? EVENT_TEXTS[event.kind] : '',
    when: formatEventAt({ value: event.at, timeZone, now }) ?? '',
  };
}
