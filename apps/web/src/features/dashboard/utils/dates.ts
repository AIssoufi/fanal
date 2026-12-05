import type { CalendarPeriod } from '../../calendar/types';
import { addDays, capitalizeFirst, formatWithOrdinal, getPeriod } from '../../calendar/utils/days';
import { getMonthPeriod, shiftMonth } from '../../calendar/utils/month';
import { parseDateField } from '../../../utils/timeZones';
import {
  DAY_NUMBER_FORMAT,
  FULL_DATE_FORMAT,
  SHORT_DATE_FORMAT,
  MONTH_NAME_FORMAT,
  PREVIOUS_MONTH_SHIFT,
  SHORT_WEEKDAY_FORMAT,
  WEEK_DAYS,
} from '../constants/dates';

/**
 * Writes the day above the greeting, « Jeudi 3 décembre 2026 », or « Mardi 1er décembre 2026 ».
 *
 * @param day The day, `YYYY-MM-DD`.
 * @returns The day in full, capitalized, or an empty text for a malformed day.
 */
export function formatFullDate(day: string): string {
  const parsed = parseDateField(day);
  return parsed
    ? capitalizeFirst(formatWithOrdinal({ format: FULL_DATE_FORMAT, date: parsed }))
    : '';
}

/**
 * Writes a day without its year, above the greeting of a phone (MobileHome mockup).
 *
 * @param day The day, `YYYY-MM-DD`.
 * @returns « Jeudi 3 décembre », « Vendredi 1er janvier », or an empty text for a malformed day.
 */
export function formatShortDate(day: string): string {
  const parsed = parseDateField(day);
  return parsed
    ? capitalizeFirst(formatWithOrdinal({ format: SHORT_DATE_FORMAT, date: parsed }))
    : '';
}

/**
 * Writes the name of the month of a day, as the labels of the figures speak of it.
 *
 * @param day A day of the month, `YYYY-MM-DD`.
 * @returns « décembre », or an empty text for a malformed day.
 */
export function formatMonthName(day: string): string {
  const parsed = parseDateField(day);
  return parsed ? MONTH_NAME_FORMAT.format(parsed) : '';
}

/** Months whose posts the figures of the dashboard count. */
export interface DashboardPeriods {
  /** The current month, on the clock of the user. */
  month: CalendarPeriod;
  /** First day of the previous month, `YYYY-MM-01`, to name it. */
  previousMonthDay: string;
  /** The previous month, on the clock of the user. */
  previousMonth: CalendarPeriod;
}

/** Parameters of {@link getDashboardPeriods}. */
export interface GetDashboardPeriodsParams {
  /** The day it is for the user, `YYYY-MM-DD`. */
  today: string;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Gives the current month and the previous one on the clock of the user, from midnight of their
 * first day to midnight of the first day of the next one.
 *
 * @param params The day and the time zone.
 * @returns The two months, or `undefined` for a malformed day or an unknown time zone.
 * @example
 *   getDashboardPeriods({ today: '2026-12-03', timeZone: 'Europe/Paris' });
 *   // { month: { from: '2026-11-30T23:00:00.000Z', to: '2026-12-31T23:00:00.000Z' },
 *   //   previousMonthDay: '2026-11-01',
 *   //   previousMonth: { from: '2026-10-31T23:00:00.000Z', to: '2026-11-30T23:00:00.000Z' } }
 */
export function getDashboardPeriods({
  today,
  timeZone,
}: GetDashboardPeriodsParams): DashboardPeriods | undefined {
  const previousMonthDay = shiftMonth({ day: today, months: PREVIOUS_MONTH_SHIFT });
  if (previousMonthDay === undefined) {
    return undefined;
  }
  const month = getMonthPeriod({ day: today, timeZone });
  const previousMonth = getMonthPeriod({ day: previousMonthDay, timeZone });
  if (!month || !previousMonth) {
    return undefined;
  }
  return { month, previousMonthDay, previousMonth };
}

/** Parameters of {@link getComingDaysPeriod}. */
export interface GetComingDaysPeriodParams {
  /** The day it is for the user, `YYYY-MM-DD`. */
  today: string;
  /** Days of the period, today included. */
  days: number;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Gives the days to come on the clock of the user, from midnight today to midnight some days
 * later.
 *
 * @param params The day, the number of days and the time zone.
 * @returns The period, or `undefined` for a malformed day or an unknown time zone.
 * @example getComingDaysPeriod({ today: '2026-12-03', days: 7, timeZone: 'Europe/Paris' })
 * // { from: '2026-12-02T23:00:00.000Z', to: '2026-12-09T23:00:00.000Z' }
 */
export function getComingDaysPeriod({
  today,
  days,
  timeZone,
}: GetComingDaysPeriodParams): CalendarPeriod | undefined {
  const end = addDays({ day: today, days });
  return end === undefined ? undefined : getPeriod({ start: today, end, timeZone });
}

/** Parameters of {@link getWeekPeriod}. */
export interface GetWeekPeriodParams {
  /** The day it is for the user, `YYYY-MM-DD`. */
  today: string;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Gives the week ahead on the clock of the user, from midnight today to midnight seven days
 * later, the period of « Cette semaine ».
 *
 * @param params The day and the time zone.
 * @returns The period, or `undefined` for a malformed day or an unknown time zone.
 * @example getWeekPeriod({ today: '2026-12-03', timeZone: 'Europe/Paris' })
 * // { from: '2026-12-02T23:00:00.000Z', to: '2026-12-09T23:00:00.000Z' }
 */
export function getWeekPeriod({
  today,
  timeZone,
}: GetWeekPeriodParams): CalendarPeriod | undefined {
  return getComingDaysPeriod({ today, days: WEEK_DAYS, timeZone });
}

/** A day as the box of « Cette semaine » shows it. */
export interface WeekDayLabel {
  /** Short weekday, « jeu. ». */
  weekday: string;
  /** Day of the month, « 3 ». */
  day: string;
}

/**
 * Writes a day as the box on the left of a post of « Cette semaine ».
 *
 * @param day The day, `YYYY-MM-DD`.
 * @returns `{ weekday: 'jeu.', day: '3' }`, or empty texts for a malformed day.
 */
export function formatWeekDay(day: string): WeekDayLabel {
  const parsed = parseDateField(day);
  if (!parsed) {
    return { weekday: '', day: '' };
  }
  return { weekday: SHORT_WEEKDAY_FORMAT.format(parsed), day: DAY_NUMBER_FORMAT.format(parsed) };
}
