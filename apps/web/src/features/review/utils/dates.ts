import {
  FIRST_DAY_OF_MONTH,
  FIRST_DAY_ORDINAL,
  MS_PER_DAY,
  MS_PER_MINUTE,
} from '../../../constants/dates';
import { APP_LOCALE } from '../../../constants/locale';
import { parseDateField, toZonedDateTime } from '../../../utils/timeZones';
import { formatScheduleHour } from '../../compose/utils/schedule';
import {
  LONG_DAY_FORMAT,
  PLANNED_DAY_FORMAT,
  SHORT_DAY_FORMAT,
  YEAR_FORMAT,
  YESTERDAY_OFFSET,
} from '../constants/dates';
import { REVIEW_DATE_TEXTS } from '../constants/texts';

/** Parameters of the formatters of the dates of the Review screen. */
export interface ReviewDateParams {
  /** Date of the API, in UTC, possibly missing or malformed. */
  value: string | null | undefined;
  /** IANA time zone of the user. */
  timeZone: string;
  /** Time of the display, in milliseconds since 1970. */
  now: number;
}

/** A date on the clock of the user, beside the day of the display. */
interface PlacedDate {
  /** Its day, at midnight UTC. */
  day: Date;
  /** Its time, such as "09 h 30". */
  hour: string;
  /** Days from the day of the display: 0 the same day, -1 the day before. */
  dayOffset: number;
  /** Whether it falls in the year of the display, which then goes unwritten. */
  isSameYear: boolean;
}

/**
 * Places a date on the clock of the user, beside the day of the display.
 *
 * @param params The date, the time zone and the time of the display.
 * @returns The day, the time and how far they are, or `undefined` for a missing or malformed date,
 *   a time of the display that is not one, or an unknown time zone.
 */
function placeDate({ value, timeZone, now }: ReviewDateParams): PlacedDate | undefined {
  if (!Number.isFinite(now)) {
    return undefined;
  }
  const zoned = toZonedDateTime({ value, timeZone });
  const today = toZonedDateTime({ value: new Date(now).toISOString(), timeZone });
  const day = zoned && parseDateField(zoned.date);
  const todayDay = today && parseDateField(today.date);
  const hour = zoned && formatScheduleHour(zoned.time);
  if (!day || !todayDay || hour === undefined) {
    return undefined;
  }
  return {
    day,
    hour,
    dayOffset: Math.round((day.getTime() - todayDay.getTime()) / MS_PER_DAY),
    isSameYear: day.getUTCFullYear() === todayDay.getUTCFullYear(),
  };
}

/** Parameters of {@link formatDay}. */
interface FormatDayParams {
  /** Day, at midnight UTC. */
  day: Date;
  /** Format of the day, with a long or a short month. */
  format: Intl.DateTimeFormatOptions;
  /** Whether to write its year. */
  withYear: boolean;
}

/**
 * Writes a day, the first of the month as an ordinal, as the mockups do.
 *
 * @param params The day, its format and whether to write its year.
 * @returns "jeudi 10 décembre", "vendredi 1er janvier 2027", "lundi 30 nov." or "10 déc.".
 */
function formatDay({ day, format, withYear }: FormatDayParams): string {
  const options = withYear ? { ...format, ...YEAR_FORMAT } : format;
  return new Intl.DateTimeFormat(APP_LOCALE, options)
    .formatToParts(day)
    .map(({ type, value }) =>
      type === 'day' && value === FIRST_DAY_OF_MONTH ? FIRST_DAY_ORDINAL : value,
    )
    .join('');
}

/**
 * Writes when a post goes out, as the line under the title of the Review mockup does.
 *
 * @param params The planned date, the time zone and the time of the display.
 * @returns "le jeudi 10 décembre à 09 h 30", with the year when it is not the current one, or
 *   `undefined` without a valid date.
 * @example formatPlannedOn({ value: '2026-12-10T08:30:00Z', timeZone: 'Europe/Paris', now })
 */
export function formatPlannedOn(params: ReviewDateParams): string | undefined {
  const placed = placeDate(params);
  if (!placed) {
    return undefined;
  }
  const day = formatDay({ day: placed.day, format: LONG_DAY_FORMAT, withYear: !placed.isSameYear });
  return `${REVIEW_DATE_TEXTS.on} ${day} ${REVIEW_DATE_TEXTS.at} ${placed.hour}`;
}

/**
 * Writes the day a post goes out, as the « À valider » card of the Dashboard mockup does.
 *
 * @param params The planned date, the time zone and the time of the display.
 * @returns "10 déc.", "1er janv. 2027" for another year, or `undefined` without a valid date.
 * @example formatPlannedDay({ value: '2026-12-10T08:30:00Z', timeZone: 'Europe/Paris', now })
 */
export function formatPlannedDay(params: ReviewDateParams): string | undefined {
  const placed = placeDate(params);
  if (!placed) {
    return undefined;
  }
  return formatDay({ day: placed.day, format: PLANNED_DAY_FORMAT, withYear: !placed.isSameYear });
}

/**
 * Writes when a post was submitted, as the line under the title of the Review mockup does: the
 * same day and the day before by their name, an older day in full.
 *
 * @param params The date of the submission, the time zone and the time of the display.
 * @returns "hier à 17 h 42", "aujourd’hui à 09 h 05", "le lundi 30 novembre à 17 h 42", or
 *   `undefined` without a valid date.
 * @example formatSubmittedAt({ value: '2026-12-02T16:42:00Z', timeZone: 'Europe/Paris', now })
 */
export function formatSubmittedAt(params: ReviewDateParams): string | undefined {
  const placed = placeDate(params);
  if (!placed) {
    return undefined;
  }
  const at = `${REVIEW_DATE_TEXTS.at} ${placed.hour}`;
  if (placed.dayOffset === 0) {
    return `${REVIEW_DATE_TEXTS.today} ${at}`;
  }
  if (placed.dayOffset === YESTERDAY_OFFSET) {
    return `${REVIEW_DATE_TEXTS.yesterday} ${at}`;
  }
  const day = formatDay({ day: placed.day, format: LONG_DAY_FORMAT, withYear: !placed.isSameYear });
  return `${REVIEW_DATE_TEXTS.on} ${day} ${at}`;
}

/**
 * Writes when an event of the history happened, as the Review mockup does: within a minute
 * « à l’instant », the same day and the day before with their time, an older day alone.
 *
 * @param params The date of the event, the time zone and the time of the display.
 * @returns "à l’instant", "hier 17 h 42", "aujourd’hui 09 h 05", "lundi 30 nov.", or `undefined`
 *   without a valid date.
 * @example formatEventAt({ value: '2026-11-30T09:00:00Z', timeZone: 'Europe/Paris', now })
 */
export function formatEventAt(params: ReviewDateParams): string | undefined {
  const placed = placeDate(params);
  if (!placed) {
    return undefined;
  }
  const elapsedMs = Math.abs(params.now - Date.parse(params.value ?? ''));
  if (elapsedMs < MS_PER_MINUTE) {
    return REVIEW_DATE_TEXTS.justNow;
  }
  if (placed.dayOffset === 0) {
    return `${REVIEW_DATE_TEXTS.today} ${placed.hour}`;
  }
  if (placed.dayOffset === YESTERDAY_OFFSET) {
    return `${REVIEW_DATE_TEXTS.yesterday} ${placed.hour}`;
  }
  return formatDay({ day: placed.day, format: SHORT_DAY_FORMAT, withYear: !placed.isSameYear });
}
