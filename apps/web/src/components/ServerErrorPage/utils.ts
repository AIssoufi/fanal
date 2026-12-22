import { APP_LOCALE, DEFAULT_TIME_ZONE } from '../../constants/locale';
import { AUTO_RETRY_DELAY_MS, MS_PER_SECOND } from './constants';

/** Day, month, year, hours and minutes of a moment, as the support reference writes them. */
const MOMENT_FORMAT = new Intl.DateTimeFormat(APP_LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: DEFAULT_TIME_ZONE,
});

/**
 * Tells whether a value counts tries that failed: a whole number above zero.
 *
 * @param value Value to check, possibly not a number.
 * @returns Whether some tries failed.
 */
function isFailedAttemptCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) > 0;
}

/**
 * Writes what happened to the tries of the server error page: nothing before the first try,
 * then how many failed and when Fanal tries again by itself.
 *
 * @param failedAttempts Tries that failed since the page showed.
 * @returns The status text, empty for no failed try or a value that is not a count.
 * @example getRetryStatusText(2)
 * // "Toujours indisponible après 2 essais. Nouvelle tentative automatique dans 30 secondes."
 */
export function getRetryStatusText(failedAttempts: unknown): string {
  if (!isFailedAttemptCount(failedAttempts)) {
    return '';
  }
  const tries = failedAttempts > 1 ? 'essais' : 'essai';
  const delaySeconds = AUTO_RETRY_DELAY_MS / MS_PER_SECOND;
  const outcome = `Toujours indisponible après ${String(failedAttempts)} ${tries}.`;
  const nextTry = `Nouvelle tentative automatique dans ${String(delaySeconds)} secondes.`;
  return `${outcome} ${nextTry}`;
}

/**
 * Writes a moment as the support reference shows it, in French, in the time zone of the user.
 *
 * @param moment Moment to write.
 * @returns The moment, such as "3 déc. 2026, 13 h 54", or an empty text for an invalid date.
 */
export function formatErrorMoment(moment: unknown): string {
  const isValidDate = moment instanceof Date && !Number.isNaN(moment.getTime());
  if (!isValidDate) {
    return '';
  }
  const parts = new Map(
    MOMENT_FORMAT.formatToParts(moment).map(({ type, value }) => [type, value]),
  );
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.get(type) ?? '';
  return `${read('day')} ${read('month')} ${read('year')}, ${read('hour')} h ${read('minute')}`;
}

/** Parameters of {@link getSupportReferenceText}. */
export interface GetSupportReferenceTextParams {
  /** Reference of the error, such as "7F3A-21C9". */
  reference?: string;
  /** When the error happened. */
  occurredAt?: Date;
}

/**
 * Writes the line that gives the support what it needs to find the error: its reference and,
 * when known, its moment.
 *
 * @param params The reference and the moment of the error.
 * @returns The line, or an empty text without a reference.
 * @example getSupportReferenceText({ reference: '7F3A-21C9', occurredAt })
 * // "Référence de l’erreur pour le support : 7F3A-21C9 · 3 déc. 2026, 13 h 54"
 */
export function getSupportReferenceText({
  reference,
  occurredAt,
}: GetSupportReferenceTextParams): string {
  const code = typeof reference === 'string' ? reference.trim() : '';
  if (code === '') {
    return '';
  }
  const moment = formatErrorMoment(occurredAt);
  const suffix = moment === '' ? '' : ` · ${moment}`;
  return `Référence de l’erreur pour le support\u00a0: ${code}${suffix}`;
}
