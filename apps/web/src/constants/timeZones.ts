/**
 * Offset of a time zone as `Intl` writes it with `timeZoneName: 'longOffset'`: "GMT+05:30",
 * "GMT-05:00", or "GMT" alone for no offset.
 */
export const LONG_OFFSET = /^GMT(?:([+-])(\d{2}):(\d{2}))?$/;

/** Locale whose `Intl` writes the offsets in the "GMT+05:30" form read by {@link LONG_OFFSET}. */
export const OFFSET_LOCALE = 'en-US';

/** Start of a written offset, as in the Profile and Main mockups: "UTC+1". */
export const UTC_PREFIX = 'UTC';

/** Sign of an offset behind UTC, the minus sign of the mockup ("UTC−5"), not a hyphen. */
export const MINUS_SIGN = '−';

/** Sign of an offset ahead of UTC, or of no offset ("UTC+0"). */
export const PLUS_SIGN = '+';

/** Minutes of an offset that is a whole number of hours, left out of "UTC+1". */
export const WHOLE_HOUR_MINUTES = '00';

/** Minutes in an hour, to count an offset in minutes. */
export const MINUTES_PER_HOUR = 60;

/** A day of a date field, `YYYY-MM-DD`, as `<input type="date">` gives it. */
export const DATE_FIELD_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/u;

/** A time of a time field, `HH:MM`, with seconds that some browsers add, as `<input type="time">`. */
export const TIME_FIELD_PATTERN = /^(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/u;

/** Highest hour of a day, 23, on a 24-hour clock. */
export const MAX_HOUR = 23;

/** Highest minute of an hour. */
export const MAX_MINUTE = 59;

/** Parts of a date that `Intl` writes for {@link DATE_FIELD_PATTERN} and {@link TIME_FIELD_PATTERN}. */
export const FIELD_PARTS_FORMAT = {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
} as const satisfies Intl.DateTimeFormatOptions;
