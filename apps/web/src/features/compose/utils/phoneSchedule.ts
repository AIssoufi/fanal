import { APP_LOCALE } from '../../../constants/locale';
import { parseDateField } from '../../../utils/timeZones';
import { SHORT_SCHEDULE_DAY_FORMAT } from '../constants/schedule';
import { MODE_OPTIONS, PHONE_SCHEDULE_TEXTS, SUMMARY_TEXTS } from '../constants/texts';
import type { ComposeMode } from '../store/types';
import { type FormatClockMomentParams, formatScheduleHour, joinDayParts } from './schedule';

/**
 * Writes a day and a time of the clock of the user as the « Programmation » button of a phone
 * does, capitalized, with a short month.
 *
 * @param params The day and the time.
 * @returns "Jeudi 10 déc. à 09 h 30", or `undefined` without a valid day and time.
 * @example formatShortClockMoment({ date: '2026-12-10', time: '09:30' })
 */
export function formatShortClockMoment({
  date,
  time,
}: FormatClockMomentParams): string | undefined {
  const day = parseDateField(date);
  const hour = formatScheduleHour(time);
  if (!day || hour === undefined) {
    return undefined;
  }
  const shortDay = joinDayParts(
    new Intl.DateTimeFormat(APP_LOCALE, SHORT_SCHEDULE_DAY_FORMAT).formatToParts(day),
  );
  const capitalized = shortDay.charAt(0).toLocaleUpperCase(APP_LOCALE) + shortDay.slice(1);
  return `${capitalized} ${SUMMARY_TEXTS.hour} ${hour}`;
}

/** Parameters of {@link getPhoneScheduleLabel}. */
export interface GetPhoneScheduleLabelParams extends FormatClockMomentParams {
  /** Mode of "Programmation". */
  mode: ComposeMode;
}

/**
 * Tells what the « Programmation » button of a phone shows under its label: the planned date in
 * « Programmer », or « Date à choisir » without a full one; the name of the mode otherwise.
 *
 * @returns "Jeudi 10 déc. à 09 h 30", "Date à choisir", "Publier maintenant" or "Brouillon".
 * @example getPhoneScheduleLabel({ mode: 'draft', date: '', time: '' }) // "Brouillon"
 */
export function getPhoneScheduleLabel({ mode, date, time }: GetPhoneScheduleLabelParams): string {
  if (mode !== 'schedule') {
    const option = MODE_OPTIONS.find(({ value }) => value === mode);
    return option?.label ?? PHONE_SCHEDULE_TEXTS.noDate;
  }
  return formatShortClockMoment({ date, time }) ?? PHONE_SCHEDULE_TEXTS.noDate;
}
