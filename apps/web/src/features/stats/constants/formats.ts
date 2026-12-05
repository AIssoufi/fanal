/** Figures shown after the comma of a rate: "4,4 %". */
export const RATE_DIGITS = 1;

/** Unit after a rate, with its space, as the mockup writes it. */
export const RATE_SUFFIX = ' %';

/** Rate of a period without impression, as the mockup writes it. */
export const ZERO_RATE = '0 %';

/** Percent in a whole. */
export const PERCENT = 100;

/** Days of a week, from Monday to Sunday, which the ISO weeks count. */
export const DAYS_PER_WEEK = 7;

/** Day of a week that decides its year, Thursday, in ISO 8601. */
export const ISO_WEEK_THURSDAY = 4;

/** Number of Sunday in `Date.getUTCDay`, the seventh day of an ISO week. */
export const SUNDAY = 0;

/** Format of a weekday under the chart over 7 days: "ven.". */
export const WEEKDAY_FORMAT: Intl.DateTimeFormatOptions = { weekday: 'short', timeZone: 'UTC' };

/** Format of the day of a top post: "1 déc.", then "1er déc.". */
export const TOP_POST_DATE_FORMAT: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'short',
};
