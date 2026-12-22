import type { PostResponse } from '../../../api/types';
import { toZonedDateTime } from '../../../utils/timeZones';
import { YEAR_LENGTH } from '../constants/move';
import { MOVE_TEXTS, MOVE_TOASTS, NO_BREAK_SPACE } from '../constants/moveTexts';
import { capitalizeFirst, formatDayLabel, getToday } from './days';
import { formatHour } from './entries';

/** Parameters of {@link formatMoveDay}. */
export interface FormatMoveDayParams {
  /** The day, `YYYY-MM-DD`. */
  date: string;
  /** The day it is, `YYYY-MM-DD`, whose year is left out. */
  today: string;
}

/**
 * Writes a day in a sentence, its number and its month on one line, with the year when it is not
 * the current one.
 *
 * @param params The day and the day it is.
 * @returns « jeudi 3 décembre », « vendredi 1er janvier 2027 », or an empty text for a malformed
 *   day.
 */
export function formatMoveDay({ date, today }: FormatMoveDayParams): string {
  const label = formatDayLabel(date);
  if (label === '') {
    return '';
  }
  const year = date.slice(0, YEAR_LENGTH);
  const isCurrentYear = year === today.slice(0, YEAR_LENGTH);
  const [weekday = '', ...dayAndMonth] = label.split(' ');
  const parts = isCurrentYear ? dayAndMonth : [...dayAndMonth, year];
  return `${weekday} ${parts.join(NO_BREAK_SPACE)}`;
}

/**
 * Writes a time in a sentence, on one line.
 *
 * @param time The time, `HH:MM`.
 * @returns « 12 h 00 », with non-breaking spaces.
 */
export function formatMoveHour(time: string): string {
  return formatHour(time).replaceAll(' ', NO_BREAK_SPACE);
}

/** Parameters of {@link formatMoveMoment}. */
export interface FormatMoveMomentParams extends FormatMoveDayParams {
  /** The time, `HH:MM`. */
  time: string;
}

/**
 * Writes a moment in a sentence.
 *
 * @param params The day, the time and the day it is.
 * @returns « jeudi 3 décembre à 12 h 00 », or an empty text for a malformed day.
 */
export function formatMoveMoment({ date, time, today }: FormatMoveMomentParams): string {
  const day = formatMoveDay({ date, today });
  return day === '' ? '' : `${day} ${MOVE_TEXTS.at} ${formatMoveHour(time)}`;
}

/** Parameters of {@link describePlannedDate}. */
export interface DescribePlannedDateParams {
  /** The post. */
  post: Pick<PostResponse, 'title' | 'scheduled_at'>;
  /** IANA time zone of the user. */
  timeZone: string;
  /** The day it is, `YYYY-MM-DD`. */
  today: string;
}

/**
 * Writes the description of « Déplacer la publication », the current date of the post.
 *
 * @param params The post, the time zone and the day it is.
 * @returns « « Portrait de verrier » est prévue le jeudi 3 décembre à 12 h 00. », « Cette
 *   publication est prévue… » without a title, or an empty text for a post without a date.
 */
export function describePlannedDate({ post, timeZone, today }: DescribePlannedDateParams): string {
  const planned = toZonedDateTime({ value: post.scheduled_at, timeZone });
  if (!planned) {
    return '';
  }
  return `${namePostInSentence(post.title)} ${MOVE_TEXTS.plannedOn} ${formatMoveMoment({ ...planned, today })}.`;
}

/**
 * Names a post at the start of a sentence.
 *
 * @param title Title of the post, which may be missing.
 * @returns « « Portrait de verrier » », or « Cette publication » without a title.
 */
export function namePostInSentence(title: string | null | undefined): string {
  const trimmed = title?.trim() ?? '';
  return trimmed === '' ? MOVE_TEXTS.untitled : quoteTitle(trimmed);
}

/**
 * Quotes the title of a post.
 *
 * @param title The title.
 * @returns « Portrait de verrier » between its quotes, which stay with it.
 */
export function quoteTitle(title: string): string {
  return `«${NO_BREAK_SPACE}${title}${NO_BREAK_SPACE}»`;
}

/**
 * Names the button that moves a post, on its row or its card.
 *
 * @param title Title of the post, or the start of its text.
 * @returns « Déplacer « Portrait de verrier » », or « Déplacer » without a title.
 */
export function getMoveLabel(title: string): string {
  const trimmed = title.trim();
  return trimmed === '' ? MOVE_TEXTS.move : `${MOVE_TEXTS.move} ${quoteTitle(trimmed)}`;
}

/** Parameters of {@link describeChosenDate}. */
export interface DescribeChosenDateParams extends FormatMoveMomentParams {
  /** Whether the post repeats each day. */
  isDaily: boolean;
}

/**
 * Writes the line above the buttons of the dialog: the date chosen, or, for a daily post, that the
 * rest of its series follows.
 *
 * @param params The date chosen, the day it is and whether the post repeats.
 * @returns « Samedi 5 décembre à 12 h 00 », « Cette publication se répète chaque jour. Les
 *   suivantes partiront à partir du mardi 8 décembre, à 18 h 00. », or an empty text without a
 *   full date.
 */
export function describeChosenDate({
  date,
  time,
  today,
  isDaily,
}: DescribeChosenDateParams): string {
  const day = formatMoveDay({ date, today });
  const isComplete = day !== '' && time !== '';
  if (!isComplete) {
    return '';
  }
  return isDaily
    ? `${MOVE_TEXTS.daily} ${day}${MOVE_TEXTS.dailyAt} ${formatMoveHour(time)}.`
    : capitalizeFirst(formatMoveMoment({ date, time, today }));
}

/** Parameters of {@link describeMove} and {@link describeUndoneMove}. */
export interface DescribeMoveParams {
  /** The post, at its new date. */
  post: Pick<PostResponse, 'scheduled_at' | 'status' | 'repeat_rule'>;
  /** IANA time zone of the user. */
  timeZone: string;
  /** The time it is. */
  now: Date;
}

/**
 * Writes the date of a post in a toast.
 *
 * @param params The post, the time zone and the time it is.
 * @returns « samedi 5 décembre à 12 h 00 », or an empty text without a date.
 */
function formatPostMoment({ post, timeZone, now }: DescribeMoveParams): string {
  const planned = toZonedDateTime({ value: post.scheduled_at, timeZone });
  return planned ? formatMoveMoment({ ...planned, today: getToday({ now, timeZone }) }) : '';
}

/**
 * Writes the toast of a move: the new date, then that the post still waits for its review, or that
 * a daily series follows. Nothing goes out before the review, so a daily post to review says only
 * the first.
 *
 * @param params The post moved, the time zone and the time it is.
 * @returns « Publication déplacée au samedi 5 décembre à 12 h 00. », and what follows.
 */
export function describeMove(params: DescribeMoveParams): string {
  const moment = formatPostMoment(params);
  const { status, repeat_rule: repeatRule } = params.post;
  const isDaily = repeatRule !== null;
  const moved = `${isDaily ? MOVE_TOASTS.movedDaily : MOVE_TOASTS.moved} ${moment}.`;
  if (status === 'pending_review') {
    return `${moved} ${MOVE_TOASTS.stillToReview}`;
  }
  return isDaily ? `${moved} ${MOVE_TOASTS.nextOnes}` : moved;
}

/**
 * Writes the toast of a move undone.
 *
 * @param params The post back at its former date, the time zone and the time it is.
 * @returns « Déplacement annulé : la publication est de nouveau prévue le jeudi 3 décembre à
 *   12 h 00. »
 */
export function describeUndoneMove(params: DescribeMoveParams): string {
  return `${MOVE_TOASTS.undone} ${formatPostMoment(params)}.`;
}
