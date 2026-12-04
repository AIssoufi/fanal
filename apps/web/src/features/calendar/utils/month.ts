import { APP_LOCALE } from '../../../constants/locale';
import { MS_PER_DAY } from '../../../constants/dates';
import { fromZonedDateTime, parseDateField, toZonedDateTime } from '../../../utils/timeZones';
import { DATE_FIELD_LENGTH, DAYS_PER_WEEK, FIRST_DAY, MIDNIGHT } from '../constants/calendar';
import type { CalendarDay } from '../types';

/** Month and year of a title, « décembre 2026 », on the UTC clock of a date field. */
const MONTH_TITLE_FORMAT = new Intl.DateTimeFormat(APP_LOCALE, {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Day of a hidden label, « jeudi 3 décembre », on the UTC clock of a date field. */
const DAY_LABEL_FORMAT = new Intl.DateTimeFormat(APP_LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/** Short weekday of « À venir », « jeu. », on the UTC clock of a date field. */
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
function toDateField(date: Date): string {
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

/** Period of the calendar, as `GET /calendar` takes it. */
export interface MonthPeriod {
  /** Midnight of the first day of the month, on the clock of the user, in UTC. */
  from: string;
  /** Midnight of the first day of the next month, on the clock of the user, in UTC. */
  to: string;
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
export function getMonthPeriod({ day, timeZone }: GetMonthPeriodParams): MonthPeriod | undefined {
  const first = shiftMonth({ day, months: 0 });
  const next = shiftMonth({ day, months: 1 });
  if (first === undefined || next === undefined) {
    return undefined;
  }
  const from = fromZonedDateTime({ date: first, time: MIDNIGHT, timeZone });
  const to = fromZonedDateTime({ date: next, time: MIDNIGHT, timeZone });
  if (!from || !to) {
    return undefined;
  }
  return { from: from.toISOString(), to: to.toISOString() };
}

/**
 * Writes the title of a month, « Décembre 2026 ».
 *
 * @param day A day of the month, `YYYY-MM-DD`.
 * @returns The month and the year, the month capitalized, or an empty text for a malformed day.
 */
export function formatMonthTitle(day: string): string {
  const parsed = parseDateField(day);
  if (!parsed) {
    return '';
  }
  const title = MONTH_TITLE_FORMAT.format(parsed);
  return `${title.charAt(0).toLocaleUpperCase(APP_LOCALE)}${title.slice(1)}`;
}

/**
 * Writes a day in full, for the screen readers, « jeudi 3 décembre ».
 *
 * @param date The day, `YYYY-MM-DD`.
 * @returns The day, or an empty text for a malformed day.
 */
export function formatDayLabel(date: string): string {
  const parsed = parseDateField(date);
  return parsed ? DAY_LABEL_FORMAT.format(parsed) : '';
}

/**
 * Writes the short weekday of a day, « jeu. », as « À venir » does.
 *
 * @param date The day, `YYYY-MM-DD`.
 * @returns The weekday, or an empty text for a malformed day.
 */
export function formatShortWeekday(date: string): string {
  const parsed = parseDateField(date);
  return parsed ? SHORT_WEEKDAY_FORMAT.format(parsed) : '';
}
