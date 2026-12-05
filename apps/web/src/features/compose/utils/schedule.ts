import { FIRST_DAY_OF_MONTH, FIRST_DAY_ORDINAL } from '../../../constants/dates';
import { APP_LOCALE } from '../../../constants/locale';
import { parseDateField, parseTimeField, toZonedDateTime } from '../../../utils/timeZones';
import {
  HOUR_SEPARATOR,
  PREVIEW_DAY_FORMAT,
  SCHEDULE_DAY_FORMAT,
  TIME_DIGITS,
} from '../constants/schedule';
import { FULL_PREVIEW_TEXTS, PREVIEW_WHEN, SUMMARY_TEXTS } from '../constants/texts';
import type { ComposeMode } from '../store/types';

/**
 * Writes the day of the "Date" field as the sentence of "Programmation" does, with the first of
 * the month as an ordinal, as the other mockups write it.
 *
 * @param date Day of the field, `YYYY-MM-DD`, possibly empty or malformed.
 * @returns "jeudi 10 décembre", "vendredi 1er janvier", or `undefined` without a day.
 * @example formatScheduleDay('2026-12-10') // "jeudi 10 décembre"
 */
export function formatScheduleDay(date: string): string | undefined {
  const day = parseDateField(date);
  if (!day) {
    return undefined;
  }
  return joinDayParts(new Intl.DateTimeFormat(APP_LOCALE, SCHEDULE_DAY_FORMAT).formatToParts(day));
}

/**
 * Joins the parts of a formatted day, with the first of the month as an ordinal, « 1er ».
 *
 * @param parts Parts of the day, from `Intl.DateTimeFormat#formatToParts`.
 * @returns The day, such as "vendredi 1er janvier".
 * @example joinDayParts(new Intl.DateTimeFormat('fr-FR', { day: 'numeric' }).formatToParts(day))
 */
export function joinDayParts(parts: readonly Intl.DateTimeFormatPart[]): string {
  return parts
    .map(({ type, value }) =>
      type === 'day' && value === FIRST_DAY_OF_MONTH ? FIRST_DAY_ORDINAL : value,
    )
    .join('');
}

/**
 * Writes the time of the "Heure" field as the mockups do.
 *
 * @param time Time of the field, `HH:MM`, possibly empty or malformed.
 * @returns "09 h 30", or `undefined` without a time.
 */
export function formatScheduleHour(time: string): string | undefined {
  const clockTime = parseTimeField(time);
  if (!clockTime) {
    return undefined;
  }
  const hours = String(clockTime.hours).padStart(TIME_DIGITS, '0');
  const minutes = String(clockTime.minutes).padStart(TIME_DIGITS, '0');
  return `${hours}${HOUR_SEPARATOR}${minutes}`;
}

/**
 * Says how many accounts a post goes out on, inside the sentence of "Programmation".
 *
 * @param count Number of chosen accounts; a negative or non-integer count reads as none.
 * @returns "aucun compte", "1 compte" or "3 comptes".
 */
export function formatAccountCount(count: number): string {
  const isCount = Number.isInteger(count) && count > 0;
  if (!isCount) {
    return SUMMARY_TEXTS.noAccount;
  }
  return count === 1 ? SUMMARY_TEXTS.oneAccount : `${String(count)} ${SUMMARY_TEXTS.manyAccounts}`;
}

/** Parameters of {@link getScheduleSummary}. */
export interface GetScheduleSummaryParams {
  /** Mode chosen in "Programmation". */
  mode: ComposeMode;
  /** Day of the "Date" field, possibly empty. */
  date: string;
  /** Time of the "Heure" field, possibly empty. */
  time: string;
  /** Whether the post repeats each day. */
  repeat: boolean;
  /** Number of chosen accounts. */
  accountCount: number;
}

/**
 * Writes the sentence under "Programmation", which tells what the primary button will do.
 *
 * @param params The mode, the planned date, the repetition and the accounts.
 * @returns "Sera publiée le jeudi 10 décembre à 09 h 30 sur 3 comptes.", "Publication immédiate
 *   sur 1 compte." or the sentence of a draft.
 */
export function getScheduleSummary({
  mode,
  date,
  time,
  repeat,
  accountCount,
}: GetScheduleSummaryParams): string {
  const where = formatAccountCount(accountCount);
  if (mode === 'now') {
    return `${SUMMARY_TEXTS.now} ${where}${SUMMARY_TEXTS.end}`;
  }
  if (mode === 'draft') {
    return SUMMARY_TEXTS.draft;
  }
  const day = formatScheduleDay(date);
  const hour = formatScheduleHour(time);
  const end = repeat ? SUMMARY_TEXTS.repeat : SUMMARY_TEXTS.end;
  const isDated = day !== undefined && hour !== undefined;
  const moment = isDated
    ? `${SUMMARY_TEXTS.scheduled} ${day} ${SUMMARY_TEXTS.hour} ${hour}`
    : `${SUMMARY_TEXTS.unscheduled} ${SUMMARY_TEXTS.noDate}`;
  return `${moment} ${SUMMARY_TEXTS.on} ${where}${end}`;
}

/** Parameters of {@link getPreviewWhen}. */
export interface GetPreviewWhenParams {
  /** Mode chosen in "Programmation". */
  mode: ComposeMode;
  /** Day of the "Date" field, possibly empty. */
  date: string;
  /** Time of the "Heure" field, possibly empty. */
  time: string;
}

/**
 * Says when the preview shows the post going out, after the handle of the account.
 *
 * @param params The mode and the planned date.
 * @returns "à l’instant", "brouillon", "10 déc. à 09 h 30", or "programmé" without a full date.
 */
export function getPreviewWhen({ mode, date, time }: GetPreviewWhenParams): string {
  if (mode === 'now') {
    return PREVIEW_WHEN.now;
  }
  if (mode === 'draft') {
    return PREVIEW_WHEN.draft;
  }
  const day = parseDateField(date);
  const hour = formatScheduleHour(time);
  if (!day || hour === undefined) {
    return PREVIEW_WHEN.scheduled;
  }
  const shortDay = new Intl.DateTimeFormat(APP_LOCALE, PREVIEW_DAY_FORMAT).format(day);
  return `${shortDay} ${SUMMARY_TEXTS.hour} ${hour}`;
}

/** Parameters of {@link formatClockMoment}. */
export interface FormatClockMomentParams {
  /** Day of the "Date" field, `YYYY-MM-DD`, possibly empty or malformed. */
  date: string;
  /** Time of the "Heure" field, `HH:MM`, possibly empty or malformed. */
  time: string;
}

/**
 * Writes a day and a time of the clock of the user as a moment, capitalized, as the Scheduled
 * and FullPreview mockups do.
 *
 * @param params The day and the time.
 * @returns "Jeudi 10 décembre à 09 h 30", or `undefined` without a valid day and time.
 * @example formatClockMoment({ date: '2026-12-10', time: '09:30' })
 */
export function formatClockMoment({ date, time }: FormatClockMomentParams): string | undefined {
  const day = formatScheduleDay(date);
  const hour = formatScheduleHour(time);
  if (day === undefined || hour === undefined) {
    return undefined;
  }
  const capitalized = day.charAt(0).toLocaleUpperCase(APP_LOCALE) + day.slice(1);
  return `${capitalized} ${SUMMARY_TEXTS.hour} ${hour}`;
}

/** Parameters of {@link getFullPreviewSubtitle}. */
export interface GetFullPreviewSubtitleParams {
  /** Mode of "Programmation". */
  mode: ComposeMode;
  /** Day of the "Date" field. */
  date: string;
  /** Time of the "Heure" field. */
  time: string;
  /** Accounts the post goes out on. */
  accountCount: number;
}

/**
 * Writes the line under the title of the full preview, as the FullPreview mockup does: the
 * planned date of a scheduled post, then its accounts. Another mode, or a post without a full
 * date, shows the accounts alone.
 *
 * @param params The mode, the planned day and time, and the count of the accounts.
 * @returns "Jeudi 10 décembre à 09 h 30 · 3 comptes", or "3 comptes".
 */
export function getFullPreviewSubtitle({
  mode,
  date,
  time,
  accountCount,
}: GetFullPreviewSubtitleParams): string {
  const accounts = formatAccountCount(accountCount);
  const moment = mode === 'schedule' ? formatClockMoment({ date, time }) : undefined;
  return moment ? `${moment}${FULL_PREVIEW_TEXTS.separator}${accounts}` : accounts;
}

/** Parameters of {@link formatScheduledMoment}. */
export interface FormatScheduledMomentParams {
  /** Planned date of the API, in UTC, possibly missing or malformed. */
  value: string | null | undefined;
  /** IANA time zone of the user. */
  timeZone: string;
}

/**
 * Writes the planned date of a scheduled post, as the Scheduled mockup does, on the clock of the
 * user.
 *
 * @param params The planned date and the time zone.
 * @returns "Jeudi 10 décembre à 09 h 30", or `undefined` for a missing or malformed date.
 * @example formatScheduledMoment({ value: '2026-12-10T08:30:00Z', timeZone: 'Europe/Paris' })
 */
export function formatScheduledMoment({
  value,
  timeZone,
}: FormatScheduledMomentParams): string | undefined {
  const zoned = toZonedDateTime({ value, timeZone });
  return zoned ? formatClockMoment(zoned) : undefined;
}
