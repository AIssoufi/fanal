import { APP_LOCALE } from '../../../constants/locale';

/** Day in full with its year, « jeudi 3 décembre 2026 », on the UTC clock of a date field. */
export const FULL_DATE_FORMAT = new Intl.DateTimeFormat(APP_LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Name of a month, « décembre », on the UTC clock of a date field. */
export const MONTH_NAME_FORMAT = new Intl.DateTimeFormat(APP_LOCALE, {
  month: 'long',
  timeZone: 'UTC',
});

/** Months from the current one back to the one whose publications the dashboard counts. */
export const PREVIOUS_MONTH_SHIFT = -1;
