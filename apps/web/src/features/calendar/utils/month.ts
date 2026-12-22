import { MS_PER_DAY } from '../../../constants/dates';
import { APP_LOCALE } from '../../../constants/locale';
import { parseDateField } from '../../../utils/timeZones';
import { DAYS_PER_WEEK, FIRST_DAY } from '../constants/calendar';
import type { CalendarDay, CalendarPeriod } from '../types';
import { capitalizeFirst, getPeriod, toDateField } from './days';

/** Month and year of a title, « décembre 2026 », on the UTC clock of a date field. */
const MONTH_TITLE_FORMAT = new Intl.DateTimeFormat(APP_LOCALE, {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Parameters of {@link shiftMonth}. */
export interface ShiftMonthParams {
  /** A day of the month to move from, `YYYY-MM-DD`. */
  day: string;
  /** Months to move by, negative to go back. */
  months: number;
}

/**
 * Gives the first day of the month some months away.
 *
 * @param params The day and the number of months.
 * @returns `YYYY-MM-01`, or `undefined` for a malformed day.
 * @example shiftMonth({ day: '2026-12-31', months: 1 }) // '2027-01-01'
 */
export function shiftMonth({ day, months }: ShiftMonthParams): string | undefined {
  const parsed = parseDateField(day);
  if (!parsed) {
    return undefined;
  }
  const first = Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth() + months, FIRST_DAY);
  return toDateField(new Date(first));
}

/**
 * Gives the first day of the month of a day.
 *
 * @param day The day, `YYYY-MM-DD`.
 * @returns `YYYY-MM-01`, or `undefined` for a malformed day.
 */
export function getMonthStart(day: string): string | undefined {
  return shiftMonth({ day, months: 0 });
}

/**
 * Lists the days of the grid of a month: whole weeks from Monday, with the days of the months
 * around it that fill its first and last weeks.
 *
 * @param day A day of the month, `YYYY-MM-DD`.
 * @returns 28 to 42 days, or none for a malformed day.
 * @example getMonthGrid('2026-12-03') // 35 days, from Monday 30 November to Sunday 3 January
 */
export function getMonthGrid(day: string): CalendarDay[] {
  const parsed = parseDateField(day);
  if (!parsed) {
    return [];
  }
  const year = parsed.getUTCFullYear();
  const month = parsed.getUTCMonth();
  const first = new Date(Date.UTC(year, month, FIRST_DAY));
  // Monday is the first column: Sunday, day 0 of `getUTCDay`, is the last.
  const leadingDays = (first.getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  const monthLength = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const weeks = Math.ceil((leadingDays + monthLength) / DAYS_PER_WEEK);
  const start = first.getTime() - leadingDays * MS_PER_DAY;
  return Array.from({ length: weeks * DAYS_PER_WEEK }, (_, index) => {
    const date = new Date(start + index * MS_PER_DAY);
    return {
      date: toDateField(date),
      dayNumber: date.getUTCDate(),
      isInMonth: date.getUTCMonth() === month,
    };
  });
}

/** Parameters of {@link getMonthPeriod}. */
export interface GetMonthPeriodParams {
  /** A day of the month, `YYYY-MM-DD`. */
  day: string;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Gives the period of a month on the clock of the user, from midnight of its first day to
 * midnight of the first day of the next one.
 *
 * @param params The day and the time zone.
 * @returns The period, or `undefined` for a malformed day or an unknown time zone.
 * @example getMonthPeriod({ day: '2026-12-03', timeZone: 'Europe/Paris' })
 * // { from: '2026-11-30T23:00:00.000Z', to: '2026-12-31T23:00:00.000Z' }
 */
export function getMonthPeriod({
  day,
  timeZone,
}: GetMonthPeriodParams): CalendarPeriod | undefined {
  const start = shiftMonth({ day, months: 0 });
  const end = shiftMonth({ day, months: 1 });
  if (start === undefined || end === undefined) {
    return undefined;
  }
  return getPeriod({ start, end, timeZone });
}

/**
 * Writes the title of a month, « Décembre 2026 ».
 *
 * @param day A day of the month, `YYYY-MM-DD`.
 * @returns The month and the year, the month capitalized, or an empty text for a malformed day.
 */
export function formatMonthTitle(day: string): string {
  const parsed = parseDateField(day);
  return parsed ? capitalizeFirst(MONTH_TITLE_FORMAT.format(parsed)) : '';
}
