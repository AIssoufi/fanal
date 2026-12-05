import type { CalendarPeriod } from '../../calendar/types';
import { capitalizeFirst, formatWithOrdinal } from '../../calendar/utils/days';
import { getMonthPeriod, shiftMonth } from '../../calendar/utils/month';
import { parseDateField } from '../../../utils/timeZones';
import { FULL_DATE_FORMAT, MONTH_NAME_FORMAT, PREVIOUS_MONTH_SHIFT } from '../constants/dates';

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
