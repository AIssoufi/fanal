import type { PostResponse } from '../../../api/types';
import { fromZonedDateTime, toZonedDateTime, type ZonedDateTime } from '../../../utils/timeZones';
import { DRAG_TEXTS, DRAG_TOASTS } from '../constants/drag';
import { MOVE_TEXTS } from '../constants/moveTexts';
import type { CalendarDay, CalendarPeriod } from '../types';
import { formatMoveDay, formatMoveHour, formatMoveMoment, quoteTitle } from './moveSentences';

/** Why a day does not take the post held. */
export type DayRefusal = 'pastDay' | 'otherMonth';

/** Parameters of {@link getDayRefusal}. */
export interface GetDayRefusalParams {
  /** Day of the grid. */
  day: CalendarDay;
  /** The day it is, `YYYY-MM-DD`; every day is ahead without it. */
  today?: string;
}

/**
 * Tells why a day of the grid does not take a post. A past day of another month is past first:
 * going to that month would not help.
 *
 * @param params The day and the day it is.
 * @returns The reason, or `undefined` for a day of the month from today on.
 */
export function getDayRefusal({ day, today = '' }: GetDayRefusalParams): DayRefusal | undefined {
  if (day.date < today) {
    return 'pastDay';
  }
  return day.isInMonth ? undefined : 'otherMonth';
}

/** Parameters of {@link isDayClosed}. */
export interface IsDayClosedParams extends GetDayRefusalParams {
  /** Day of the post held, `YYYY-MM-DD`; every day is open without it. */
  heldDate?: string;
}

/**
 * Tells whether a post is held and a day does not take it, which dims the day; the day of the post
 * is never refused.
 *
 * @param params The day, the day it is and that of the post held.
 * @returns Whether the day is dimmed.
 */
export function isDayClosed({ day, today, heldDate }: IsDayClosedParams): boolean {
  const isAnotherDay = heldDate !== undefined && heldDate !== day.date;
  return isAnotherDay && getDayRefusal({ day, today }) !== undefined;
}

/** What a day does with the post held over it. */
export type DropDay =
  | {
      /** The day the post comes from: a drop there changes nothing. */
      kind: 'own';
      /** The day, `YYYY-MM-DD`. */
      date: string;
      /** Time of the post. */
      time: string;
    }
  | {
      /** The day takes the post. */
      kind: 'open';
      /** The day, `YYYY-MM-DD`. */
      date: string;
      /** Time that the post keeps, or the next valid one when that day skips it. */
      time: string;
    }
  | {
      /** The day does not take the post. */
      kind: 'refused';
      /** The day, `YYYY-MM-DD`. */
      date: string;
      /** Why. */
      reason: DayRefusal;
    };

/** Parameters of {@link getDropDay}. */
export interface GetDropDayParams extends GetDayRefusalParams {
  /** Day and time of the post held, on the clock of the user. */
  origin: ZonedDateTime;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Tells what a day does with the post held over it.
 *
 * @param params The day, the day it is, the date of the post and the time zone.
 * @returns Whether the day takes the post, at which time, or why not.
 */
export function getDropDay({ day, today, origin, timeZone }: GetDropDayParams): DropDay {
  const { date } = day;
  if (date === origin.date) {
    return { kind: 'own', date, time: origin.time };
  }
  const reason = getDayRefusal({ day, today });
  if (reason) {
    return { kind: 'refused', date, reason };
  }
  const moment = fromZonedDateTime({ date, time: origin.time, timeZone });
  const kept = moment && toZonedDateTime({ value: moment.toISOString(), timeZone });
  return { kind: 'open', date, time: kept?.time ?? origin.time };
}

/** Toast of each reason for which the API keeps a post at its date; none for a viewer. */
const REFUSAL_TOASTS: Readonly<
  Record<NonNullable<PostResponse['move']['reason']>, string | undefined>
> = {
  role_not_allowed: undefined,
  admin_only: DRAG_TOASTS.adminOnly,
  review_required: MOVE_TEXTS.reviewRequired,
  published: DRAG_TOASTS.published,
  being_sent: DRAG_TOASTS.beingSent,
  failed: DRAG_TOASTS.failed,
};

/**
 * Writes why a post cannot be dragged.
 *
 * @param post The post, whose `move` a bad answer may lack.
 * @returns The toast, or `undefined` for a post that moves, for a viewer or without a known reason.
 */
export function getDragRefusalText(
  post: Partial<Pick<PostResponse, 'move'>> | undefined,
): string | undefined {
  const reason = post?.move?.reason;
  return reason ? REFUSAL_TOASTS[reason] : undefined;
}

/** Parameters of {@link describeLift}. */
export interface DescribeLiftParams {
  /** Title of the post, or the start of its text. */
  title: string;
  /** Its date, on the clock of the user. */
  origin: ZonedDateTime;
  /** The day it is, `YYYY-MM-DD`. */
  today: string;
}

/**
 * Writes what screen readers say once a post is held.
 *
 * @param params The post and the day it is.
 * @returns « « Portrait de verrier » : déplacement commencé, depuis jeudi 3 décembre à 12 h 00. »
 */
export function describeLift({ title, origin, today }: DescribeLiftParams): string {
  const trimmed = title.trim();
  const name = trimmed === '' ? MOVE_TEXTS.untitled : quoteTitle(trimmed);
  return `${name}${DRAG_TEXTS.lifted} ${formatMoveMoment({ ...origin, today })}.`;
}

/** Parameters of {@link describeDropDay}. */
export interface DescribeDropDayParams {
  /** The day aimed at. */
  dropDay: DropDay;
  /** The day it is, `YYYY-MM-DD`. */
  today: string;
}

/**
 * Writes what screen readers say of the day aimed at.
 *
 * @param params The day aimed at and the day it is.
 * @returns « samedi 5 décembre, 12 h 00 », « mercredi 2 décembre, jour passé » or « jeudi 3 décembre,
 * place d’origine ».
 */
export function describeDropDay({ dropDay, today }: DescribeDropDayParams): string {
  const day = formatMoveDay({ date: dropDay.date, today });
  switch (dropDay.kind) {
    case 'own':
      return `${day}, ${DRAG_TEXTS.own}`;
    case 'refused':
      return `${day}, ${DRAG_TEXTS[dropDay.reason].toLowerCase()}`;
    case 'open':
      return `${day}, ${formatMoveHour(dropDay.time)}`;
  }
}

/** A post on its way to a new date. */
export interface PostMove {
  /** The post, as the user saw it. */
  post: PostResponse;
  /** Its new date, in ISO 8601. */
  scheduledAt: string;
}

/** Parameters of {@link applyMoves}. */
export interface ApplyMovesParams {
  /** Posts of the period, as the API answered them. */
  posts: readonly PostResponse[];
  /** Moves being saved. */
  moves: readonly PostMove[];
  /** Period shown; no post comes into it without one. */
  period?: CalendarPeriod;
}

/**
 * Places the posts being saved at their new date: a post that leaves the period goes away, and one
 * that comes from another month comes in.
 *
 * @param params The posts, the moves and the period.
 * @returns The posts of the period, the earliest first.
 */
export function applyMoves({ posts, moves, period }: ApplyMovesParams): readonly PostResponse[] {
  if (moves.length === 0) {
    return posts;
  }
  const movedIds = new Set(moves.map(({ post }) => post.id));
  const others = posts.filter(({ id }) => !movedIds.has(id));
  const arrivals = moves
    .map(({ post, scheduledAt }) => ({ ...post, scheduled_at: scheduledAt }))
    .filter(({ scheduled_at: scheduledAt }) => isInPeriod({ scheduledAt, period }));
  return sortByDate([...others, ...arrivals]);
}

/** Parameters of {@link isInPeriod}. */
interface IsInPeriodParams {
  /** Date of a post, in ISO 8601. */
  scheduledAt: string;
  /** Period, if any. */
  period: CalendarPeriod | undefined;
}

/** Tells whether a date is in a period, its end excluded. */
function isInPeriod({ scheduledAt, period }: IsInPeriodParams): boolean {
  if (!period) {
    return false;
  }
  const moment = Date.parse(scheduledAt);
  return moment >= Date.parse(period.from) && moment < Date.parse(period.to);
}

/** Sorts posts by date, the earliest first; posts at the same date keep their order. */
function sortByDate(posts: readonly PostResponse[]): PostResponse[] {
  const momentOf = ({ scheduled_at: scheduledAt }: PostResponse) => Date.parse(scheduledAt ?? '');
  return [...posts].sort((first, second) => momentOf(first) - momentOf(second));
}
