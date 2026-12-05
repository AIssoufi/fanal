/** A day of the screen with its weekday: « jeudi 10 décembre ». The day is read at midnight UTC. */
export const LONG_DAY_FORMAT = {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
} as const satisfies Intl.DateTimeFormatOptions;

/** A day of the history, its month cut short: « lundi 30 nov. ». */
export const SHORT_DAY_FORMAT = {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
} as const satisfies Intl.DateTimeFormatOptions;

/** A planned day of the posts to review, without its weekday: « 10 déc. ». */
export const PLANNED_DAY_FORMAT = {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
} as const satisfies Intl.DateTimeFormatOptions;

/** The year, added to a day of another year than the current one: « lundi 30 nov. 2025 ». */
export const YEAR_FORMAT = { year: 'numeric' } as const satisfies Intl.DateTimeFormatOptions;

/** Days between today and yesterday, on the clock of the user. */
export const YESTERDAY_OFFSET = -1;
