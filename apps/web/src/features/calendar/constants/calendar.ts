/** Days of a week, the number of columns of the month. */
export const DAYS_PER_WEEK = 7;

/** Posts that « À venir » lists at most, as the Calendar mockup does. */
export const UPCOMING_LIMIT = 6;

/** Time of the start of a day, the bounds of the period of a month. */
export const MIDNIGHT = '00:00';

/** Length of a day of a date field, `YYYY-MM-DD`. */
export const DATE_FIELD_LENGTH = 10;

/** Number of the first day of a month. */
export const FIRST_DAY = 1;

/** Months that the arrows of the month view move by. */
export const MONTH_STEP = 1;

/** Weeks that the arrows of the week view move by. */
export const WEEK_STEP = 1;

/** First hour of the week, from the CalendarWeek mockup. */
export const FIRST_HOUR = 8;

/** Hour that ends the week, left out: its last slot starts at 19:00. */
export const LAST_HOUR = 20;

/** Minutes in an hour. */
export const MINUTES_PER_HOUR = 60;

/** Digits of an hour of the week, « 08:00 ». */
export const HOUR_DIGITS = 2;

/** Height of an hour of the week, in pixels, from the CalendarWeek mockup. */
export const HOUR_HEIGHT_PX = 56;

/** Space between the top of its hour and a post of the week, in pixels. */
export const WEEK_EVENT_OFFSET_PX = 2;

/** Space between a post of the week and the sides of its day, in pixels. */
export const WEEK_EVENT_INSET_PX = 4;

/** Minutes that a post takes in the week: two posts closer than that sit side by side. */
export const WEEK_EVENT_MINUTES = 60;
