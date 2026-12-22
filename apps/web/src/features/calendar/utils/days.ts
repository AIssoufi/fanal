import { FIRST_DAY_OF_MONTH, FIRST_DAY_ORDINAL, MS_PER_DAY } from '../../../constants/dates';
import { APP_LOCALE } from '../../../constants/locale';
import { fromZonedDateTime, parseDateField, toZonedDateTime } from '../../../utils/timeZones';
import { DATE_FIELD_LENGTH, MIDNIGHT } from '../constants/calendar';
import { CALENDAR_TEXTS } from '../constants/texts';
import type { CalendarPeriod } from '../types';

/** Day in full, « jeudi 3 décembre », on the UTC clock of a date field. */
const LONG_DAY_FORMAT = new Intl.DateTimeFormat(APP_LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/** Day and month, « 30 novembre », on the UTC clock of a date field. */
const DAY_AND_MONTH_FORMAT = new Intl.DateTimeFormat(APP_LOCALE, {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/** Short weekday, « jeu. », on the UTC clock of a date field. */
const SHORT_WEEKDAY_FORMAT = new Intl.DateTimeFormat(APP_LOCALE, {
  weekday: 'short',
  timeZone: 'UTC',
});

/**
 * Writes a day at midnight UTC as a date field.
 *
 * @param date The day.
 * @returns `YYYY-MM-DD`.
 */
export function toDateField(date: Date): string {
  return date.toISOString().slice(0, DATE_FIELD_LENGTH);
}

/** Parameters of {@link getToday}. */
export interface GetTodayParams {
  /** Time it is. */
  now: Date;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Gives the day that it is on the clock of the user.
 *
 * @param params The time and the time zone.
 * @returns `YYYY-MM-DD`; the day in UTC for an unknown time zone.
 */
export function getToday({ now, timeZone }: GetTodayParams): string {
  const value = now.toISOString();
  return toZonedDateTime({ value, timeZone })?.date ?? value.slice(0, DATE_FIELD_LENGTH);
}

/** Parameters of {@link addDays}. */
export interface AddDaysParams {
  /** The day to start from, `YYYY-MM-DD`. */
  day: string;
  /** Days to add, negative to go back. */
  days: number;
}

/**
 * Gives the day some days away.
 *
 * @param params The day and the number of days.
 * @returns `YYYY-MM-DD`, or `undefined` for a malformed day.
 * @example addDays({ day: '2026-11-30', days: 7 }) // '2026-12-07'
 */
export function addDays({ day, days }: AddDaysParams): string | undefined {
  const parsed = parseDateField(day);
  return parsed ? toDateField(new Date(parsed.getTime() + days * MS_PER_DAY)) : undefined;
}

/** Parameters of {@link getPeriod}. */
export interface GetPeriodParams {
  /** First day of the period, `YYYY-MM-DD`. */
  start: string;
  /** Day after its last one, `YYYY-MM-DD`. */
  end: string;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Gives a period of days on the clock of the user, from midnight of its first day to midnight of
 * the day after its last one.
 *
 * @param params The days and the time zone.
 * @returns The period, or `undefined` for a malformed day or an unknown time zone.
 * @example getPeriod({ start: '2026-11-30', end: '2026-12-07', timeZone: 'Europe/Paris' })
 * // { from: '2026-11-29T23:00:00.000Z', to: '2026-12-06T23:00:00.000Z' }
 */
export function getPeriod({ start, end, timeZone }: GetPeriodParams): CalendarPeriod | undefined {
  const from = fromZonedDateTime({ date: start, time: MIDNIGHT, timeZone });
  const to = fromZonedDateTime({ date: end, time: MIDNIGHT, timeZone });
  if (!from || !to) {
    return undefined;
  }
  return { from: from.toISOString(), to: to.toISOString() };
}

/** Parameters of {@link formatWithOrdinal}. */
export interface FormatWithOrdinalParams {
  /** Format of the day. */
  format: Intl.DateTimeFormat;
  /** The day, at midnight UTC. */
  date: Date;
}

/**
 * Writes a day with the first of the month as an ordinal, « 1er décembre », as the mockups do.
 *
 * @param params The format and the day.
 * @returns The day written.
 */
export function formatWithOrdinal({ format, date }: FormatWithOrdinalParams): string {
  return format
    .formatToParts(date)
    .map(({ type, value }) => {
      const isFirstDay = type === 'day' && value === FIRST_DAY_OF_MONTH;
      return isFirstDay ? FIRST_DAY_ORDINAL : value;
    })
    .join('');
}

/**
 * Writes a day in full, « jeudi 3 décembre », or « mardi 1er décembre ».
 *
 * @param date The day, `YYYY-MM-DD`.
 * @returns The day, or an empty text for a malformed day.
 */
export function formatDayLabel(date: string): string {
  const parsed = parseDateField(date);
  return parsed ? formatWithOrdinal({ format: LONG_DAY_FORMAT, date: parsed }) : '';
}

/** Parameters of {@link formatDayWithPosts}. */
export interface FormatDayWithPostsParams {
  /** The day, `YYYY-MM-DD`. */
  date: string;
  /** Number of its posts; none by default. */
  postCount?: number;
}

/**
 * Writes a day in full with the number of its posts, « jeudi 3 décembre, 2 publications », or the
 * day alone without a post.
 *
 * @returns The day and its posts, or an empty text for a malformed day.
 */
export function formatDayWithPosts({ date, postCount = 0 }: FormatDayWithPostsParams): string {
  const dayLabel = formatDayLabel(date);
  const hasPosts = postCount > 0;
  if (!dayLabel || !hasPosts) {
    return dayLabel;
  }
  const noun = postCount === 1 ? CALENDAR_TEXTS.onePost : CALENDAR_TEXTS.severalPosts;
  return `${dayLabel}${CALENDAR_TEXTS.listSeparator}${String(postCount)} ${noun}`;
}

/**
 * Writes the day and the month of a day, « 30 novembre », or « 1er février ».
 *
 * @param date The day, `YYYY-MM-DD`.
 * @returns The day and the month, or an empty text for a malformed day.
 */
export function formatDayAndMonth(date: string): string {
  const parsed = parseDateField(date);
  return parsed ? formatWithOrdinal({ format: DAY_AND_MONTH_FORMAT, date: parsed }) : '';
}

/**
 * Writes the short weekday of a day, « jeu. ».
 *
 * @param date The day, `YYYY-MM-DD`.
 * @returns The weekday, or an empty text for a malformed day.
 */
export function formatShortWeekday(date: string): string {
  const parsed = parseDateField(date);
  return parsed ? SHORT_WEEKDAY_FORMAT.format(parsed) : '';
}

/**
 * Capitalizes the first letter of a text, as a title or a sentence starts.
 *
 * @param text The text, « décembre 2026 ».
 * @returns « Décembre 2026 ».
 */
export function capitalizeFirst(text: string): string {
  return `${text.charAt(0).toLocaleUpperCase(APP_LOCALE)}${text.slice(1)}`;
}
