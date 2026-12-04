import { parseDateField } from '../../../utils/timeZones';
import { DAYS_PER_WEEK, FIRST_HOUR, HOUR_DIGITS, LAST_HOUR } from '../constants/calendar';
import { CALENDAR_TEXTS } from '../constants/texts';
import type { CalendarPeriod, WeekDay } from '../types';
import { addDays, formatDayAndMonth, getPeriod } from './days';

/**
 * Gives the Monday of the week of a day.
 *
 * @param day A day of the week, `YYYY-MM-DD`.
 * @returns `YYYY-MM-DD`, or `undefined` for a malformed day.
 * @example getWeekStart('2026-12-03') // '2026-11-30'
 */
export function getWeekStart(day: string): string | undefined {
  const parsed = parseDateField(day);
  if (!parsed) {
    return undefined;
  }
  // Monday comes first: Sunday, day 0 of `getUTCDay`, is the last.
  const daysSinceMonday = (parsed.getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  return addDays({ day, days: -daysSinceMonday });
}

/** Parameters of {@link shiftWeek}. */
export interface ShiftWeekParams {
  /** A day of the week to move from, `YYYY-MM-DD`. */
  day: string;
  /** Weeks to move by, negative to go back. */
  weeks: number;
}

/**
 * Gives the Monday of the week some weeks away.
 *
 * @param params The day and the number of weeks.
 * @returns `YYYY-MM-DD`, or `undefined` for a malformed day.
 * @example shiftWeek({ day: '2026-12-03', weeks: 1 }) // '2026-12-07'
 */
export function shiftWeek({ day, weeks }: ShiftWeekParams): string | undefined {
  const start = getWeekStart(day);
  return start === undefined ? undefined : addDays({ day: start, days: weeks * DAYS_PER_WEEK });
}

/**
 * Lists the days of the week of a day, from Monday to Sunday.
 *
 * @param day A day of the week, `YYYY-MM-DD`.
 * @returns Seven days, or none for a malformed day.
 */
export function getWeekDays(day: string): WeekDay[] {
  const start = getWeekStart(day);
  if (start === undefined) {
    return [];
  }
  return Array.from({ length: DAYS_PER_WEEK }, (_, index) => addDays({ day: start, days: index }))
    .filter((date) => date !== undefined)
    .map((date) => ({ date, dayNumber: Number(date.slice(date.lastIndexOf('-') + 1)) }));
}

/** Parameters of {@link getWeekPeriod}. */
export interface GetWeekPeriodParams {
  /** A day of the week, `YYYY-MM-DD`. */
  day: string;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Gives the period of a week on the clock of the user, from midnight of its Monday to midnight
 * of the next Monday.
 *
 * @param params The day and the time zone.
 * @returns The period, or `undefined` for a malformed day or an unknown time zone.
 * @example getWeekPeriod({ day: '2026-12-03', timeZone: 'Europe/Paris' })
 * // { from: '2026-11-29T23:00:00.000Z', to: '2026-12-06T23:00:00.000Z' }
 */
export function getWeekPeriod({ day, timeZone }: GetWeekPeriodParams): CalendarPeriod | undefined {
  const start = getWeekStart(day);
  const end = shiftWeek({ day, weeks: 1 });
  if (start === undefined || end === undefined) {
    return undefined;
  }
  return getPeriod({ start, end, timeZone });
}

/**
 * Writes the title of a week, « Semaine du 30 novembre », as the CalendarWeek mockup does.
 *
 * @param day A day of the week, `YYYY-MM-DD`.
 * @returns The title, or an empty text for a malformed day.
 */
export function formatWeekTitle(day: string): string {
  const start = getWeekStart(day);
  return start === undefined ? '' : `${CALENDAR_TEXTS.weekOf} ${formatDayAndMonth(start)}`;
}

/**
 * Lists the hours of the week, from 08:00 to 19:00, as the CalendarWeek mockup writes them.
 *
 * @returns One label per hour.
 */
export function listHourLabels(): string[] {
  return Array.from(
    { length: LAST_HOUR - FIRST_HOUR },
    (_, index) => `${String(FIRST_HOUR + index).padStart(HOUR_DIGITS, '0')}:00`,
  );
}
