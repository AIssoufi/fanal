import { APP_LOCALE, DEFAULT_TIME_ZONE } from '../../../constants/locale';
import {
  DAYS_PER_MONTH,
  FIRST_DAY_OF_MONTH,
  FIRST_DAY_ORDINAL,
  LONG_OFFSET,
  MINUS_SIGN,
  MONTHS_PER_YEAR,
  MS_PER_DAY,
  OFFSET_LOCALE,
  PLUS_SIGN,
  PROFILE_TIME_ZONES,
  UTC_PREFIX,
  WHOLE_HOUR_MINUTES,
} from '../constants/dates';
import type { TimeZoneOption } from '../types';

/**
 * Tells whether a value is a date that can be written.
 *
 * @param date Any date, possibly an Invalid Date.
 * @returns Whether its time is a number.
 */
function isValidDate(date: Date): boolean {
  return !Number.isNaN(date.getTime());
}

/**
 * Gives a time zone that `Intl` can convert dates to: the one asked for, or Paris when it is
 * missing or unknown to the browser.
 *
 * @param timeZone IANA time zone, possibly missing or unknown.
 * @returns A time zone that `Intl` knows.
 * @example toUsableTimeZone('Europe/Lumen') // "Europe/Paris"
 */
export function toUsableTimeZone(timeZone: string | undefined): string {
  if (!timeZone) {
    return DEFAULT_TIME_ZONE;
  }
  try {
    new Intl.DateTimeFormat(APP_LOCALE, { timeZone });
    return timeZone;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

/** Parameters of {@link formatUtcOffset}. */
export interface FormatUtcOffsetParams {
  /** IANA time zone, such as `Europe/Paris`. */
  timeZone: string;
  /** Date whose offset to write: it changes with summer time. */
  date: Date;
}

/**
 * Writes the offset of a time zone from UTC on a date, as the menu of the Profile mockup does:
 * hours alone when they are whole, with the minus sign of the mockup.
 *
 * @param params The time zone and the date.
 * @returns "UTC+1", "UTC−5", "UTC+5:30" or "UTC+0", or `undefined` for a time zone or a date that
 *   `Intl` cannot read.
 * @example formatUtcOffset({ timeZone: 'America/Montreal', date }) // "UTC−5" in winter
 */
export function formatUtcOffset({ timeZone, date }: FormatUtcOffsetParams): string | undefined {
  if (!isValidDate(date)) {
    return undefined;
  }
  let offsetName: string | undefined;
  try {
    offsetName = new Intl.DateTimeFormat(OFFSET_LOCALE, { timeZone, timeZoneName: 'longOffset' })
      .formatToParts(date)
      .find((part) => part.type === 'timeZoneName')?.value;
  } catch {
    return undefined;
  }
  const match = LONG_OFFSET.exec(offsetName ?? '');
  if (!match) {
    return undefined;
  }
  const [, sign, hours, minutes] = match;
  if (sign === undefined || hours === undefined || minutes === undefined) {
    return `${UTC_PREFIX}${PLUS_SIGN}0`;
  }
  const writtenSign = sign === '-' ? MINUS_SIGN : PLUS_SIGN;
  const writtenMinutes = minutes === WHOLE_HOUR_MINUTES ? '' : `:${minutes}`;
  return `${UTC_PREFIX}${writtenSign}${String(Number(hours))}${writtenMinutes}`;
}

/** Parameters of {@link getTimeZoneOptions}. */
export interface GetTimeZoneOptionsParams {
  /** Time zone of the profile, offered too when the mockup does not list it. */
  current?: string;
  /** Date of the offsets, today. */
  date: Date;
}

/**
 * Lists the choices of the menu of the time zones: those of the Profile mockup, then the time
 * zone of the profile when it is another one, each with its offset on the date.
 *
 * @param params The time zone of the profile and the date.
 * @returns The choices, "Europe/Paris (UTC+1)"; a time zone without a known offset shows its
 *   name alone.
 */
export function getTimeZoneOptions({ current, date }: GetTimeZoneOptionsParams): TimeZoneOption[] {
  const timeZones: string[] = [...PROFILE_TIME_ZONES];
  const hasOtherCurrent = current !== undefined && current !== '' && !timeZones.includes(current);
  if (hasOtherCurrent) {
    timeZones.push(current);
  }
  return timeZones.map((timeZone) => {
    const offset = formatUtcOffset({ timeZone, date });
    return { value: timeZone, label: offset ? `${timeZone} (${offset})` : timeZone };
  });
}

/** Parameters of {@link formatSessionStart}. */
export interface FormatSessionStartParams {
  /** When the session started, in ISO 8601, or `null` when the API does not know. */
  startedAt: string | null | undefined;
  /** Time zone of the profile, Paris when missing or unknown. */
  timeZone?: string;
  /** Current date, which leaves out the year of this year. */
  now: Date;
}

/**
 * Writes the day a session started, in the time zone of the user, as the Profile mockup does:
 * "1er décembre", and the year when it is not this year.
 *
 * @param params The start of the session, the time zone and the current date.
 * @returns "1er décembre", "15 novembre" or "28 décembre 2025", or `undefined` without a valid
 *   start.
 */
export function formatSessionStart({
  startedAt,
  timeZone,
  now,
}: FormatSessionStartParams): string | undefined {
  if (!startedAt) {
    return undefined;
  }
  const start = new Date(startedAt);
  if (!isValidDate(start)) {
    return undefined;
  }
  const zone = toUsableTimeZone(timeZone);
  const yearFormat = new Intl.DateTimeFormat(APP_LOCALE, { year: 'numeric', timeZone: zone });
  const isThisYear = isValidDate(now) && yearFormat.format(start) === yearFormat.format(now);
  const parts = new Intl.DateTimeFormat(APP_LOCALE, {
    day: 'numeric',
    month: 'long',
    year: isThisYear ? undefined : 'numeric',
    timeZone: zone,
  }).formatToParts(start);
  return parts
    .map(({ type, value }) => {
      const isFirstDay = type === 'day' && value === FIRST_DAY_OF_MONTH;
      return isFirstDay ? FIRST_DAY_ORDINAL : value;
    })
    .join('');
}

/** Parameters of {@link formatPasswordAge}. */
export interface FormatPasswordAgeParams {
  /** When the password last changed, in ISO 8601. */
  changedAt: string | undefined;
  /** Current date. */
  now: Date;
}

/**
 * Tells how long ago the password changed, as the Profile mockup ends "Modifié pour la dernière
 * fois il y a 3 mois": in days within the month, then in months, then in years. A date in the
 * future, after a clock that runs late, counts as today.
 *
 * @param params When the password changed and the current date.
 * @returns "aujourd’hui", "hier", "il y a 5 jours", "le mois dernier", "il y a 3 mois",
 *   "l’année dernière" or "il y a 2 ans", or `undefined` without a valid date.
 */
export function formatPasswordAge({ changedAt, now }: FormatPasswordAgeParams): string | undefined {
  if (!changedAt) {
    return undefined;
  }
  const changed = new Date(changedAt);
  if (!isValidDate(changed) || !isValidDate(now)) {
    return undefined;
  }
  const days = Math.max(0, Math.floor((now.getTime() - changed.getTime()) / MS_PER_DAY));
  const months = Math.floor(days / DAYS_PER_MONTH);
  const relative = new Intl.RelativeTimeFormat(APP_LOCALE, { numeric: 'auto' });
  if (months < 1) {
    return relative.format(-days, 'day');
  }
  if (months < MONTHS_PER_YEAR) {
    return relative.format(-months, 'month');
  }
  return relative.format(-Math.floor(months / MONTHS_PER_YEAR), 'year');
}
