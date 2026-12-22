import { CALENDAR_TEXTS } from '../../constants/texts';
import type { OffHoursRow } from '../../utils/weekLayout';

/** Narrowest width of the week, in pixels, from the CalendarWeek mockup: below it, it scrolls. */
export const WEEK_GRID_MIN_WIDTH_PX = 780;

/** Width of the column of the hours, in pixels, from the CalendarWeek mockup. */
export const HOURS_WIDTH_PX = 60;

/** Height of a post of the week, in pixels: its hour less 4 px. */
export const WEEK_EVENT_HEIGHT_PX = 52;

/** Opacity of the wash over what has passed while a post is held, from the week-drag board. */
export const PAST_WASH_OPACITY = 0.8;

/** Names of the rows out of the hours, shown on the left of the week and read with their posts. */
export const OFF_HOURS_LABELS: Readonly<Record<OffHoursRow, string>> = {
  before: CALENDAR_TEXTS.beforeHours,
  after: CALENDAR_TEXTS.afterHours,
};
