/** Days in a month, about, to tell an old change in months. */
export const DAYS_PER_MONTH = 30;

/** Months in a year, to tell a very old change in years. */
export const MONTHS_PER_YEAR = 12;

/** Separator of the hours and the minutes in the planned dates of the Drafts mockup: "09 h 00". */
export const HOUR_SEPARATOR = ' h ';

/**
 * Format of a planned date, in the time zone of the user: weekday, day, month, year and time on
 * 24 hours, which the Drafts mockup writes "Mardi 8 décembre, 09 h 00".
 */
export const PLANNED_DATE_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
};

/** Format of the recent changes, as the Drafts mockup writes them: "il y a 2 h". */
export const SHORT_RELATIVE_FORMAT: Intl.RelativeTimeFormatOptions = {
  style: 'short',
  numeric: 'auto',
};

/** Format of the older changes, as the Drafts mockup writes them: "hier", "il y a 3 jours". */
export const LONG_RELATIVE_FORMAT: Intl.RelativeTimeFormatOptions = {
  style: 'long',
  numeric: 'auto',
};
