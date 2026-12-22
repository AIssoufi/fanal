import { MS_PER_DAY, MS_PER_MINUTE } from '../constants/dates';
import { APP_LOCALE, DEFAULT_TIME_ZONE } from '../constants/locale';
import {
  DATE_FIELD_PATTERN,
  FIELD_PARTS_FORMAT,
  LONG_OFFSET,
  MAX_HOUR,
  MAX_MINUTE,
  MINUS_SIGN,
  MINUTES_PER_HOUR,
  OFFSET_LOCALE,
  PLUS_SIGN,
  TIME_FIELD_PATTERN,
  UTC_PREFIX,
  WHOLE_HOUR_MINUTES,
} from '../constants/timeZones';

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

/** Parameters of the helpers that read the offset of a time zone. */
export interface UtcOffsetParams {
  /** IANA time zone, such as `Europe/Paris`. */
  timeZone: string;
  /** Date whose offset to read: it changes with summer time. */
  date: Date;
}

/** Offset of a time zone from UTC, as `Intl` writes it: no sign and no hours for UTC itself. */
interface LongOffset {
  /** "+" or "-", missing for no offset. */
  sign?: string;
  /** Hours on two digits, missing for no offset. */
  hours?: string;
  /** Minutes on two digits, missing for no offset. */
  minutes?: string;
}

/**
 * Reads the offset of a time zone from UTC on a date, as `Intl` writes it.
 *
 * @param params The time zone and the date.
 * @returns The parts of the offset, or `undefined` for a time zone or a date that `Intl` cannot
 *   read.
 */
function readLongOffset({ timeZone, date }: UtcOffsetParams): LongOffset | undefined {
  if (Number.isNaN(date.getTime())) {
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
  return { sign, hours, minutes };
}

/**
 * Writes the offset of a time zone from UTC on a date, as the Profile and Main mockups do: hours
 * alone when they are whole, with the minus sign of the mockup.
 *
 * @param params The time zone and the date.
 * @returns "UTC+1", "UTC−5", "UTC+5:30" or "UTC+0", or `undefined` for a time zone or a date that
 *   `Intl` cannot read.
 * @example formatUtcOffset({ timeZone: 'America/Montreal', date }) // "UTC−5" in winter
 */
export function formatUtcOffset(params: UtcOffsetParams): string | undefined {
  const offset = readLongOffset(params);
  if (!offset) {
    return undefined;
  }
  const { sign, hours, minutes } = offset;
  if (sign === undefined || hours === undefined || minutes === undefined) {
    return `${UTC_PREFIX}${PLUS_SIGN}0`;
  }
  const writtenSign = sign === '-' ? MINUS_SIGN : PLUS_SIGN;
  const writtenMinutes = minutes === WHOLE_HOUR_MINUTES ? '' : `:${minutes}`;
  return `${UTC_PREFIX}${writtenSign}${String(Number(hours))}${writtenMinutes}`;
}

/**
 * Writes a time zone with its offset on a date, as the menu of the Profile mockup and the
 * scheduling of the Main mockup do.
 *
 * @param params The time zone and the date.
 * @returns "Europe/Paris (UTC+1)", or the name alone when its offset is unknown.
 */
export function formatTimeZoneLabel(params: UtcOffsetParams): string {
  const offset = formatUtcOffset(params);
  return offset ? `${params.timeZone} (${offset})` : params.timeZone;
}

/**
 * Counts the offset of a time zone from UTC on a date, in minutes.
 *
 * @param params The time zone and the date.
 * @returns 60 for Paris in winter, -300 for Montreal, 0 for UTC, or `undefined` for a time zone
 *   or a date that `Intl` cannot read.
 */
export function getUtcOffsetMinutes(params: UtcOffsetParams): number | undefined {
  const offset = readLongOffset(params);
  if (!offset) {
    return undefined;
  }
  const { sign, hours, minutes } = offset;
  if (sign === undefined || hours === undefined || minutes === undefined) {
    return 0;
  }
  const magnitude = Number(hours) * MINUTES_PER_HOUR + Number(minutes);
  return sign === '-' ? -magnitude : magnitude;
}

/** A day and a time on the clock of a time zone, as the date and time fields hold them. */
export interface ZonedDateTime {
  /** Day, `YYYY-MM-DD`. */
  date: string;
  /** Time, `HH:MM`. */
  time: string;
}

/** Parameters of {@link toZonedDateTime}. */
export interface ToZonedDateTimeParams {
  /** Date of the API, in ISO 8601, possibly missing or malformed. */
  value: string | null | undefined;
  /** IANA time zone of the clock. */
  timeZone: string;
}

/**
 * Gives the day and the time that a date shows on the clock of a time zone, for the date and
 * time fields.
 *
 * @param params The date and the time zone.
 * @returns `{ date: '2026-12-10', time: '09:30' }`, or `undefined` for a missing or malformed date
 *   or an unknown time zone.
 * @example toZonedDateTime({ value: '2026-12-10T08:30:00Z', timeZone: 'Europe/Paris' })
 */
export function toZonedDateTime({
  value,
  timeZone,
}: ToZonedDateTimeParams): ZonedDateTime | undefined {
  if (!value) {
    return undefined;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat(OFFSET_LOCALE, {
      ...FIELD_PARTS_FORMAT,
      timeZone,
    }).formatToParts(date);
  } catch {
    return undefined;
  }
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? '';
  return {
    date: `${part('year')}-${part('month')}-${part('day')}`,
    time: `${part('hour')}:${part('minute')}`,
  };
}

/**
 * Reads the day of a date field, at midnight UTC, to write it or place a time in it.
 *
 * @param date Day of the field, `YYYY-MM-DD`, possibly empty or malformed.
 * @returns The day, or `undefined` for a missing or impossible day, such as 31 April.
 * @example parseDateField('2026-12-10') // 2026-12-10T00:00:00.000Z
 */
export function parseDateField(date: string): Date | undefined {
  const match = DATE_FIELD_PATTERN.exec(date);
  if (!match) {
    return undefined;
  }
  const [year, month, day] = match.slice(1).map(Number);
  if (year === undefined || month === undefined || day === undefined) {
    return undefined;
  }
  const parsed = new Date(Date.UTC(year, month - 1, day));
  const isImpossibleDay = parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day;
  return isImpossibleDay ? undefined : parsed;
}

/** Time of a time field, on a 24-hour clock. */
export interface ClockTime {
  /** Hours, 0 to 23. */
  hours: number;
  /** Minutes, 0 to 59. */
  minutes: number;
}

/**
 * Reads the time of a time field.
 *
 * @param time Time of the field, `HH:MM`, possibly with seconds, empty or malformed.
 * @returns The hours and the minutes, or `undefined` for a missing or impossible time (24:00).
 * @example parseTimeField('09:30') // { hours: 9, minutes: 30 }
 */
export function parseTimeField(time: string): ClockTime | undefined {
  const match = TIME_FIELD_PATTERN.exec(time);
  if (!match) {
    return undefined;
  }
  const [hours, minutes] = match.slice(1).map(Number);
  if (hours === undefined || minutes === undefined) {
    return undefined;
  }
  const isOutOfRange = hours > MAX_HOUR || minutes > MAX_MINUTE;
  return isOutOfRange ? undefined : { hours, minutes };
}

/** Parameters of {@link fromZonedDateTime}. */
export interface FromZonedDateTimeParams {
  /** Day of the date field, `YYYY-MM-DD`, possibly empty or malformed. */
  date: string;
  /** Time of the time field, `HH:MM`, possibly empty or malformed. */
  time: string;
  /** IANA time zone of the clock. */
  timeZone: string;
}

/**
 * Gives the moment that a day and a time show on the clock of a time zone. A time that summer
 * time skips, such as 02:30 on the last Sunday of March in Paris, moves forward by the hour
 * skipped; a time that the end of summer time shows twice is the first of the two.
 *
 * @param params The day, the time and the time zone.
 * @returns The moment, or `undefined` for a missing or impossible day or time (31 April, 24:00)
 *   or an unknown time zone.
 * @example fromZonedDateTime({ date: '2026-12-10', time: '09:30', timeZone: 'Europe/Paris' })
 * // 2026-12-10T08:30:00.000Z
 */
export function fromZonedDateTime({
  date,
  time,
  timeZone,
}: FromZonedDateTimeParams): Date | undefined {
  const day = parseDateField(date);
  const clockTime = parseTimeField(time);
  if (!day || !clockTime) {
    return undefined;
  }
  const clockAsUtc = new Date(day.getTime());
  clockAsUtc.setUTCHours(clockTime.hours, clockTime.minutes);
  const clockMs = clockAsUtc.getTime();
  // The offsets on both sides of a change of time: the same one on any other day.
  const offsetBefore = getUtcOffsetMinutes({ timeZone, date: new Date(clockMs - MS_PER_DAY) });
  const offsetAfter = getUtcOffsetMinutes({ timeZone, date: new Date(clockMs + MS_PER_DAY) });
  if (offsetBefore === undefined || offsetAfter === undefined) {
    return undefined;
  }
  // The earlier side first, which a time shown twice keeps.
  const shown = [offsetBefore, offsetAfter]
    .map((offset) => ({ offset, moment: new Date(clockMs - offset * MS_PER_MINUTE) }))
    .find(({ offset, moment }) => getUtcOffsetMinutes({ timeZone, date: moment }) === offset);
  // A time skipped shows on neither side: the offset before the change moves it forward.
  return shown?.moment ?? new Date(clockMs - offsetBefore * MS_PER_MINUTE);
}
