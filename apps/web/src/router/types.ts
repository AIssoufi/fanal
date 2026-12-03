import type { CALENDAR_VIEWS } from './constants';

/** View of the calendar, one of {@link CALENDAR_VIEWS}. */
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

/** Search parameters of the calendar page. */
export interface CalendarSearch {
  /** View to show; the month view when missing. */
  vue?: CalendarView;
}
