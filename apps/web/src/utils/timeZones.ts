import { APP_LOCALE, DEFAULT_TIME_ZONE } from '../constants/locale';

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
