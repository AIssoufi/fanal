/** Time zones of the menu of the Profile mockup, in its order. */
export const PROFILE_TIME_ZONES = ['Europe/Paris', 'Indian/Comoro', 'America/Montreal'] as const;

/**
 * Offset of a time zone as `Intl` writes it with `timeZoneName: 'longOffset'`: "GMT+05:30",
 * "GMT-05:00", or "GMT" alone for no offset.
 */
export const LONG_OFFSET = /^GMT(?:([+-])(\d{2}):(\d{2}))?$/;

/** Locale whose `Intl` writes the offsets in the "GMT+05:30" form read by {@link LONG_OFFSET}. */
export const OFFSET_LOCALE = 'en-US';

/** Start of an offset in the menu of the time zones, as in the mockup: "UTC+1". */
export const UTC_PREFIX = 'UTC';

/** Sign of an offset behind UTC, the minus sign of the mockup ("UTC−5"), not a hyphen. */
export const MINUS_SIGN = '−';

/** Sign of an offset ahead of UTC, or of no offset ("UTC+0"). */
export const PLUS_SIGN = '+';

/** Minutes of an offset that is a whole number of hours, left out of "UTC+1". */
export const WHOLE_HOUR_MINUTES = '00';

/** Day of the month that French writes as an ordinal: "1er décembre". */
export const FIRST_DAY_OF_MONTH = '1';

/** Ordinal of the first day of the month, "1er". */
export const FIRST_DAY_ORDINAL = '1er';

/** Milliseconds in a day, to count how long ago the password changed. */
export const MS_PER_DAY = 86_400_000;

/** Average days in a month (365.25 / 12), to count months from days. */
export const DAYS_PER_MONTH = 30.4375;

/** Months in a year. */
export const MONTHS_PER_YEAR = 12;
