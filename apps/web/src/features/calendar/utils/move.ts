import { ApiError } from '../../../api/ApiError';
import { NOT_FOUND_STATUS } from '../../../api/constants';
import { getProblemCode } from '../../../api/problems';
import type { PostResponse } from '../../../api/types';
import { fromZonedDateTime, type ZonedDateTime } from '../../../utils/timeZones';
import { DRAG_TOASTS } from '../constants/drag';
import { MOVE_REFUSAL_CODES, PAST_DATE_CODE } from '../constants/move';
import { MOVE_TEXTS, MOVE_TOASTS } from '../constants/moveTexts';

/** Why a post cannot move any more, however often the user tries. */
export type MoveRefusal =
  /** Someone changed or deleted the post. */
  | 'changed'
  /** The post is published or being sent. */
  | 'sent'
  /** The post failed to go out. */
  | 'failed'
  /** The user has become a viewer. */
  | 'role'
  /** The post waits for its review: only an admin moves it. */
  | 'adminOnly'
  /** The post is approved, and the posts of the user need a review. */
  | 'reviewRequired';

/** Why a move did not go through. */
export type MoveFailure =
  /** The new date has passed. */
  | 'past'
  | MoveRefusal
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
  const code = getProblemCode(error) ?? '';
  if (isRefusalCode(code)) {
    return MOVE_REFUSAL_CODES[code];
  }
  if (error.status === NOT_FOUND_STATUS) {
    return 'changed';
  }
  const isPast = error.problem?.errors?.some(({ code }) => code === PAST_DATE_CODE) ?? false;
  return isPast ? 'past' : 'retry';
}

/**
 * Tells whether the API refuses a move for good with a code.
 *
 * @param code Code of a problem.
 * @returns Whether {@link MOVE_REFUSAL_CODES} gives its reason.
 */
function isRefusalCode(code: string): code is keyof typeof MOVE_REFUSAL_CODES {
  return Object.hasOwn(MOVE_REFUSAL_CODES, code);
}

/** Toast of each refusal of a move. */
const REFUSAL_TOASTS: Record<MoveRefusal, string> = {
  changed: MOVE_TOASTS.changed,
  sent: MOVE_TOASTS.alreadySent,
  failed: MOVE_TOASTS.failedPost,
  role: MOVE_TOASTS.roleNotAllowed,
  adminOnly: DRAG_TOASTS.adminOnly,
  reviewRequired: MOVE_TEXTS.reviewRequired,
};

/**
 * Tells whether a move failed for good.
 *
 * @param failure Why the move failed.
 * @returns `false` for a past date and a failure to try again.
 */
export function isMoveRefusal(failure: MoveFailure): failure is MoveRefusal {
  return Object.hasOwn(REFUSAL_TOASTS, failure);
}

/** Parameters of {@link getRefusalToast}. */
export interface GetRefusalToastParams {
  /** Why the post did not move. */
  refusal: MoveRefusal;
  /** Whether « Annuler » was refused, after a move that was saved. */
  isUndo?: boolean;
}

/**
 * Gives the toast of a refused move, or of its refused « Annuler ».
 *
 * @param params The refusal, and what was refused.
 * @returns The message, the same for both unless the post changed.
 */
export function getRefusalToast({ refusal, isUndo = false }: GetRefusalToastParams): string {
  const isUndoOfChangedPost = isUndo && refusal === 'changed';
  return isUndoOfChangedPost ? MOVE_TOASTS.undoChanged : REFUSAL_TOASTS[refusal];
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
