import { ApiError } from '../../../api/ApiError';
import { getProblemCode } from '../../../api/problems';
import type { PostResponse } from '../../../api/types';
import { fromZonedDateTime, type ZonedDateTime } from '../../../utils/timeZones';
import { ALREADY_SENT_CODE, CHANGED_STATUSES, PAST_DATE_CODE } from '../constants/move';
import { MOVE_TEXTS } from '../constants/moveTexts';

/** Why a move did not go through. */
export type MoveFailure =
  /** The new date has passed. */
  | 'past'
  /** Someone changed or deleted the post, or the user may not move it any more. */
  | 'changed'
  /** The post is published or being sent. */
  | 'sent'
  /** The network or the server failed: the same move may go through later. */
  | 'retry';

/**
 * Tells why a move failed, from the answer of the API.
 *
 * @param error Error of `movePost`, or any value.
 * @returns The reason; `retry` for a lost connection, a server error or any other answer.
 * @example getMoveFailure(new TypeError('Failed to fetch')) // 'retry'
 */
export function getMoveFailure(error: unknown): MoveFailure {
  if (!(error instanceof ApiError)) {
    return 'retry';
  }
  if (getProblemCode(error) === ALREADY_SENT_CODE) {
    return 'sent';
  }
  if (CHANGED_STATUSES.includes(error.status)) {
    return 'changed';
  }
  const isPast = error.problem?.errors?.some(({ code }) => code === PAST_DATE_CODE) ?? false;
  return isPast ? 'past' : 'retry';
}

/**
 * Tells what the detail of a post says in place of « Déplacer »: only an editor whose review
 * covers the date of an approved post reads why, and how to change it.
 *
 * @param post The post, whose `move` a bad answer may lack.
 * @returns The reason to show, or `undefined`.
 */
export function getMoveRefusalText(
  post: Partial<Pick<PostResponse, 'move'>> | undefined,
): string | undefined {
  return post?.move?.reason === 'review_required' ? MOVE_TEXTS.reviewRequired : undefined;
}

/** Parameters of {@link checkMoveDate}. */
export interface CheckMoveDateParams extends ZonedDateTime {
  /** IANA time zone of the user. */
  timeZone: string;
  /** The time it is. */
  now: Date;
}

/** What {@link checkMoveDate} finds: the new date in UTC, or what is wrong with it. */
export type MoveDateCheck =
  | {
      /** New date, in ISO 8601 and in UTC. */
      scheduledAt: string;
      /** None: the date is valid. */
      issue?: undefined;
    }
  | {
      /** None: the date is refused. */
      scheduledAt?: undefined;
      /** `missing` without a full date, `past` for one that is not ahead. */
      issue: 'missing' | 'past';
    };

/**
 * Checks the date chosen before any request.
 *
 * @param params The day and the time chosen, the time zone and the time it is.
 * @returns The new date, or what is wrong with it.
 */
export function checkMoveDate({ date, time, timeZone, now }: CheckMoveDateParams): MoveDateCheck {
  const moment = fromZonedDateTime({ date, time, timeZone });
  if (!moment) {
    return { issue: 'missing' };
  }
  return isAhead({ value: moment.toISOString(), now })
    ? { scheduledAt: moment.toISOString() }
    : { issue: 'past' };
}

/** Parameters of {@link isAhead}. */
export interface IsAheadParams {
  /** Date in ISO 8601. */
  value: string;
  /** The time it is. */
  now: Date;
}

/**
 * Tells whether a date is still to come.
 *
 * @param params The date and the time it is.
 * @returns `false` for a date reached or malformed.
 */
export function isAhead({ value, now }: IsAheadParams): boolean {
  return Date.parse(value) > now.getTime();
}
