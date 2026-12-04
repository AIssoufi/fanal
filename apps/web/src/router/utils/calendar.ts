import { parseDateField } from '../../utils/timeZones';
import { CALENDAR_VIEWS } from '../constants';
import type { CalendarSearch, CalendarView } from '../types';

/**
 * Tells whether a value is a view of the calendar.
 *
 * @param value Any value, such as a search parameter typed in the address bar.
 * @returns `true` for "mois" or "semaine".
 */
export function isCalendarView(value: unknown): value is CalendarView {
  return CALENDAR_VIEWS.some((view) => view === value);
}

/**
 * Reads the search parameters of the calendar from the address: `?vue=semaine` opens the week
 * view, and anything else the month view; `?jour=2026-12-03` shows the month or the week of that
 * day, and a missing or impossible day, today.
 *
 * @param search Search parameters of the address, as the router parses them.
 * @returns The view, left out for the month view, which is the default, and the day, left out
 *   for today.
 * @example parseCalendarSearch({ vue: 'semaine', jour: '2026-12-03' })
 */
export function parseCalendarSearch(search: Record<string, unknown>): CalendarSearch {
  const { vue, jour } = search;
  const isWeekView = isCalendarView(vue) && vue !== 'mois';
  const isDay = typeof jour === 'string' && parseDateField(jour) !== undefined;
  return { ...(isWeekView && { vue }), ...(isDay && { jour }) };
}
