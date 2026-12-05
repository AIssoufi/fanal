/** Time zones of the menu of the Profile mockup, in its order. */
export const PROFILE_TIME_ZONES = ['Europe/Paris', 'Indian/Comoro', 'America/Montreal'] as const;

/** Average days in a month (365.25 / 12), to count months from days. */
export const DAYS_PER_MONTH = 30.4375;

/** Months in a year. */
export const MONTHS_PER_YEAR = 12;

/** Format of the hour a demo session opened, as the DemoProfile mockup writes it: « 14 h 32 ». */
export const SESSION_HOUR_FORMAT: Intl.DateTimeFormatOptions = {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
};

/** Format of the day, to tell whether a session opened today in the time zone of the user. */
export const SESSION_DAY_FORMAT: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
};

/** Between the hours and the minutes: « 14 h 32 ». */
export const HOUR_SEPARATOR = ' h ';

/** Before the day of a demo session that opened another day: « le 4 décembre ». */
export const DAY_PREFIX = 'le';

/** Between the day and the hour of a demo session that opened another day. */
export const DAY_HOUR_SEPARATOR = 'à';
