import { FIRST_DAY_OF_MONTH, FIRST_DAY_ORDINAL, MS_PER_DAY } from '../../../constants/dates';
import { APP_LOCALE } from '../../../constants/locale';
import { formatTimeZoneLabel, toUsableTimeZone } from '../../../utils/timeZones';
import {
  DAY_HOUR_SEPARATOR,
  DAY_PREFIX,
  DAYS_PER_MONTH,
  HOUR_SEPARATOR,
  MONTHS_PER_YEAR,
  PROFILE_TIME_ZONES,
  SESSION_DAY_FORMAT,
  SESSION_HOUR_FORMAT,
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
  return timeZones.map((timeZone) => ({
    value: timeZone,
    label: formatTimeZoneLabel({ timeZone, date }),
  }));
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

/**
 * Writes since when a session of the demo is open, in the time zone of the user: the hour alone
 * when it opened today, as the DemoProfile mockup ends « Dans la démo depuis 14 h 32 », or the day
 * and the hour otherwise, since the reset of the night may not have run (à valider par Adam).
 *
 * @param params The start of the session, the time zone and the current date.
 * @returns « 14 h 32 », or « le 4 décembre à 22 h 10 », or `undefined` without a valid start.
 * @example formatDemoSessionStart({ startedAt: '2026-12-08T13:32:00Z', now }) // "14 h 32"
 */
export function formatDemoSessionStart({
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
  const hourParts = new Intl.DateTimeFormat(APP_LOCALE, {
    ...SESSION_HOUR_FORMAT,
    timeZone: zone,
  }).formatToParts(start);
  const hour = hourParts.find(({ type }) => type === 'hour')?.value ?? '';
  const minute = hourParts.find(({ type }) => type === 'minute')?.value ?? '';
  const time = `${hour}${HOUR_SEPARATOR}${minute}`;

  const dayFormat = new Intl.DateTimeFormat(APP_LOCALE, { ...SESSION_DAY_FORMAT, timeZone: zone });
  const isToday = isValidDate(now) && dayFormat.format(start) === dayFormat.format(now);
  if (isToday) {
    return time;
  }
  const day = formatSessionStart({ startedAt, timeZone, now });
  return `${DAY_PREFIX} ${day ?? ''} ${DAY_HOUR_SEPARATOR} ${time}`;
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
