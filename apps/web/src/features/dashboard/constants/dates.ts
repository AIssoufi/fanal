import { APP_LOCALE } from '../../../constants/locale';

/** Day in full with its year, « jeudi 3 décembre 2026 », on the UTC clock of a date field. */
export const FULL_DATE_FORMAT = new Intl.DateTimeFormat(APP_LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Day without its year, « jeudi 3 décembre », on the UTC clock of a date field. */
export const SHORT_DATE_FORMAT = new Intl.DateTimeFormat(APP_LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/** Name of a month, « décembre », on the UTC clock of a date field. */
export const MONTH_NAME_FORMAT = new Intl.DateTimeFormat(APP_LOCALE, {
  month: 'long',
  timeZone: 'UTC',
});

/** Short weekday, « jeu. », on the UTC clock of a date field. */
export const SHORT_WEEKDAY_FORMAT = new Intl.DateTimeFormat(APP_LOCALE, {
  weekday: 'short',
  timeZone: 'UTC',
});

/** Day of the month, « 3 », on the UTC clock of a date field. */
export const DAY_NUMBER_FORMAT = new Intl.DateTimeFormat(APP_LOCALE, {
  day: 'numeric',
  timeZone: 'UTC',
});

/** Days of « Cette semaine », from today: the week ahead, as the mockup goes from Thursday to Tuesday. */
export const WEEK_DAYS = 7;

/** Period of a query that cannot run, for a day or a time zone that gives no period. */
export const NO_PERIOD = { from: '', to: '' } as const;

/** Days that the tip of the dashboard looks at, from today: the next two weekends fit. */
export const TIP_DAYS = 21;

/** Days after today within which the Saturday of a weekend for the tip falls. */
export const TIP_SATURDAY_HORIZON_DAYS = 14;

/** Number of Saturday for `Date.getUTCDay`. */
export const SATURDAY = 6;

/** Months from the current one back to the one whose publications the dashboard counts. */
export const PREVIOUS_MONTH_SHIFT = -1;
