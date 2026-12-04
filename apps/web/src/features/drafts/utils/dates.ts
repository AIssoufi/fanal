import {
  FIRST_DAY_OF_MONTH,
  FIRST_DAY_ORDINAL,
  MS_PER_DAY,
  MS_PER_HOUR,
  MS_PER_MINUTE,
} from '../../../constants/dates';
import { APP_LOCALE } from '../../../constants/locale';
import {
  DAYS_PER_MONTH,
  HOUR_SEPARATOR,
  LONG_RELATIVE_FORMAT,
  MONTHS_PER_YEAR,
  PLANNED_DATE_FORMAT,
  SHORT_RELATIVE_FORMAT,
} from '../constants/dates';

/**
 * Reads a date of the API.
 *
 * @param value Date in ISO 8601, possibly missing or malformed.
 * @returns The date, or `undefined` for a value that is not one.
 */
function parseDate(value: string | null | undefined): Date | undefined {
  if (!value) {
    return undefined;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/**
 * Puts the first letter of a text in capitals, as the mockup writes the weekdays.
 *
 * @param text Any text.
 * @returns The text with a capital first letter.
 */
function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase(APP_LOCALE) + text.slice(1);
}

/** Parameters of {@link formatPlannedDate}. */
export interface FormatPlannedDateParams {
  /** Planned date of the API, in UTC, possibly missing or malformed. */
  value: string | null | undefined;
  /** IANA time zone of the user, which `Intl` knows. */
  timeZone: string;
  /** Time of the display, which tells the current year. */
  now: Date;
}

/**
 * Writes a planned date as the Drafts mockup does, in the time zone of the user. The year shows
 * only when it is not the current one.
 *
 * @param params The date, the time zone and the time of the display.
 * @returns "Mardi 8 décembre, 09 h 00", "Vendredi 1er janvier 2027, 10 h 00", or `undefined` for
 *   a missing or malformed date.
 * @example formatPlannedDate({ value: '2026-12-08T08:00:00Z', timeZone: 'Europe/Paris', now })
 */
export function formatPlannedDate({
  value,
  timeZone,
  now,
}: FormatPlannedDateParams): string | undefined {
  const date = parseDate(value);
  if (!date) {
    return undefined;
  }
  const format = new Intl.DateTimeFormat(APP_LOCALE, { ...PLANNED_DATE_FORMAT, timeZone });
  const parts = Object.fromEntries(
    format.formatToParts(date).map(({ type, value: part }) => [type, part]),
  );
  const currentYear = format.formatToParts(now).find(({ type }) => type === 'year')?.value;
  const day = parts.day === FIRST_DAY_OF_MONTH ? FIRST_DAY_ORDINAL : parts.day;
  const isOtherYear = parts.year !== currentYear;
  const year = isOtherYear ? ` ${parts.year ?? ''}` : '';
  const weekday = capitalize(parts.weekday ?? '');
  const time = `${parts.hour ?? ''}${HOUR_SEPARATOR}${parts.minute ?? ''}`;
  return `${weekday} ${day ?? ''} ${parts.month ?? ''}${year}, ${time}`;
}

/** Parameters of {@link formatChangedAgo}. */
export interface FormatChangedAgoParams {
  /** Date of the change, from the API, possibly missing or malformed. */
  value: string | null | undefined;
  /** Time of the display. */
  now: Date;
}

/**
 * Tells how long ago a draft changed, as the Drafts mockup does: in minutes or hours the same
 * day, then in days, months and years. A date ahead of the display, from a clock that drifts,
 * counts as now.
 *
 * @param params The date of the change and the time of the display.
 * @returns "maintenant", "il y a 5 min", "il y a 2 h", "hier", "il y a 3 jours", "le mois
 *   dernier"…, or `undefined` for a missing or malformed date.
 * @example formatChangedAgo({ value: '2026-12-03T06:00:00Z', now }) // "il y a 2 h" at 08:00
 */
export function formatChangedAgo({ value, now }: FormatChangedAgoParams): string | undefined {
  const date = parseDate(value);
  if (!date) {
    return undefined;
  }
  const elapsedMs = Math.max(0, now.getTime() - date.getTime());
  const short = new Intl.RelativeTimeFormat(APP_LOCALE, SHORT_RELATIVE_FORMAT);
  const long = new Intl.RelativeTimeFormat(APP_LOCALE, LONG_RELATIVE_FORMAT);
  if (elapsedMs < MS_PER_MINUTE) {
    return long.format(0, 'second');
  }
  if (elapsedMs < MS_PER_HOUR) {
    return short.format(-Math.floor(elapsedMs / MS_PER_MINUTE), 'minute');
  }
  if (elapsedMs < MS_PER_DAY) {
    return short.format(-Math.floor(elapsedMs / MS_PER_HOUR), 'hour');
  }
  const days = Math.floor(elapsedMs / MS_PER_DAY);
  if (days < DAYS_PER_MONTH) {
    return long.format(-days, 'day');
  }
  const months = Math.floor(days / DAYS_PER_MONTH);
  if (months < MONTHS_PER_YEAR) {
    return long.format(-months, 'month');
  }
  return long.format(-Math.floor(months / MONTHS_PER_YEAR), 'year');
}
