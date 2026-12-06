import { MS_PER_DAY } from '../../../constants/dates';
import { parseDateField, toUsableTimeZone, toZonedDateTime } from '../../../utils/timeZones';
import { EXPIRY_WARNING_DAYS } from '../constants/dates';
import { ACCOUNTS_TEXTS, EXPIRY_TEXTS } from '../constants/texts';
import type { ConnectionState, ExpiringAccount } from '../types';

/** State of an account that Fanal can publish with. */
const CONNECTED_STATE: ConnectionState = { kind: 'connected' };

/** State of an account whose token ended. */
const EXPIRED_STATE: ConnectionState = { kind: 'expired' };

/** Days left on the last day of a token. */
const TODAY = 0;

/** Days left on the day before the last day of a token. */
const TOMORROW = 1;

/**
 * Reads a date that the API gives.
 *
 * @param value Date and time in ISO 8601, possibly missing or malformed.
 * @returns The date, or `undefined` when there is none or it cannot be read.
 * @example readDate('2026-12-08T07:00:00Z') // 2026-12-08T07:00:00.000Z
 */
export function readDate(value: string | null | undefined): Date | undefined {
  if (!value) {
    return undefined;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/**
 * Gives the day of a date on the calendar of a time zone, at midnight UTC.
 *
 * @param params The date and the time zone.
 * @returns The day, or `undefined` for a date that the calendar cannot place.
 */
function toCalendarDay({ date, timeZone }: { date: Date; timeZone: string }): Date | undefined {
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }
  const zoned = toZonedDateTime({ value: date.toISOString(), timeZone });
  return zoned && parseDateField(zoned.date);
}

/** Parameters of {@link countCalendarDays}. */
export interface CountCalendarDaysParams {
  /** First date. */
  from: Date;
  /** Second date, usually after the first. */
  to: Date;
  /** IANA time zone of the calendar; Paris when missing or unknown. */
  timeZone?: string;
}

/**
 * Counts the days between the days of two dates on the calendar of a time zone, whatever their
 * times: from 23:00 to 01:00 the next day is one day.
 *
 * @param params The two dates and the time zone.
 * @returns The days from the first to the second, negative when the second comes first; whole
 *   periods of 24 hours for a date that the calendar cannot place, and `undefined` for an
 *   invalid date.
 * @example
 *   countCalendarDays({
 *     from: new Date('2026-12-03T22:00:00Z'),
 *     to: new Date('2026-12-04T00:30:00Z'),
 *     timeZone: 'Europe/Paris',
 *   }); // 1: from 3 December at 23:00 to 4 December at 01:30 in Paris
 */
export function countCalendarDays({
  from,
  to,
  timeZone,
}: CountCalendarDaysParams): number | undefined {
  const span = to.getTime() - from.getTime();
  if (Number.isNaN(span)) {
    return undefined;
  }
  const zone = toUsableTimeZone(timeZone);
  const fromDay = toCalendarDay({ date: from, timeZone: zone });
  const toDay = toCalendarDay({ date: to, timeZone: zone });
  if (!fromDay || !toDay) {
    return Math.floor(span / MS_PER_DAY);
  }
  return Math.round((toDay.getTime() - fromDay.getTime()) / MS_PER_DAY);
}

/** Parameters of {@link readConnectionState}. */
export interface ReadConnectionStateParams {
  /** Account of the workspace, with its status and the end of its token. */
  account?: ExpiringAccount;
  /** Current time; an invalid date counts as now. */
  now?: Date;
  /** IANA time zone of the user, whose calendar counts the days left; Paris when missing. */
  timeZone?: string;
}

/**
 * Tells how the connection of an account stands now: expired when the API says so or once the
 * end of its token has passed, expiring when that end comes within {@link EXPIRY_WARNING_DAYS}
 * days of the calendar of the user, connected otherwise, as for a token without an end.
 *
 * @param params The account, the current time and the time zone of the user.
 * @returns The state, with the days left when the account expires soon.
 * @example
 *   readConnectionState({
 *     account: { status: 'connected', expires_at: '2026-12-08T07:00:00Z' },
 *     now: new Date('2026-12-03T07:00:00Z'),
 *   }); // { kind: 'expiring', days: 5 }
 */
export function readConnectionState({
  account,
  now = new Date(),
  timeZone,
}: ReadConnectionStateParams): ConnectionState {
  if (account?.status === 'expired') {
    return EXPIRED_STATE;
  }
  const end = readDate(account?.expires_at);
  if (!end) {
    return CONNECTED_STATE;
  }
  const current = Number.isNaN(now.getTime()) ? new Date() : now;
  const hasEnded = end.getTime() <= current.getTime();
  if (hasEnded) {
    return EXPIRED_STATE;
  }
  const days = countCalendarDays({ from: current, to: end, timeZone });
  const isFarAway = days === undefined || days > EXPIRY_WARNING_DAYS;
  if (isFarAway) {
    return CONNECTED_STATE;
  }
  return { kind: 'expiring', days };
}

/**
 * Tells whether an account asks to be reconnected: it expired, or expires soon.
 *
 * @param state How its connection stands.
 * @returns Whether its card and the summary ask to reconnect it.
 */
export function needsReconnection(state: ConnectionState): boolean {
  return state.kind !== 'connected';
}

/**
 * Tells when a token ends, from the days left.
 *
 * @param days Days left on the calendar of the user.
 * @returns « dans 5 jours », « demain » or « aujourd’hui ».
 */
export function formatExpiryDelay(days: number): string {
  if (days <= TODAY) {
    return EXPIRY_TEXTS.today;
  }
  if (days === TOMORROW) {
    return EXPIRY_TEXTS.tomorrow;
  }
  return `${EXPIRY_TEXTS.in} ${String(days)} ${EXPIRY_TEXTS.days}`;
}

/**
 * Tells the state of an account on its card.
 *
 * @param state How its connection stands.
 * @returns « Connecté », « Connexion expire dans 5 jours », « La connexion expire demain » or
 *   « Connexion expirée ».
 */
export function formatCardState(state: ConnectionState): string {
  if (state.kind === 'expiring') {
    const isClose = state.days <= TOMORROW;
    const start = isClose ? ACCOUNTS_TEXTS.expiresClose : ACCOUNTS_TEXTS.expiresSoon;
    return `${start} ${formatExpiryDelay(state.days)}`;
  }
  return state.kind === 'expired' ? ACCOUNTS_TEXTS.expired : ACCOUNTS_TEXTS.connected;
}

/**
 * Tells the state of an account in the Reconnect dialog, beside its name.
 *
 * @param state How its connection stands.
 * @returns « Connecté », « Expire dans 5 jours » or « Connexion expirée ».
 */
export function formatRowState(state: ConnectionState): string {
  if (state.kind === 'expiring') {
    return `${EXPIRY_TEXTS.expires} ${formatExpiryDelay(state.days)}`;
  }
  return formatCardState(state);
}
