import { isNetwork, NETWORKS } from '@fanal/ui';

import { APP_LOCALE } from '../../../constants/locale';
import { toUsableTimeZone } from '../../../utils/timeZones';
import { SHORT_MONTH_FORMAT } from '../constants/dates';
import { ACCOUNTS_TEXTS, CONNECT_TEXTS } from '../constants/texts';
import type { ConnectionState } from '../types';
import { needsReconnection } from './expiry';

/** Count of a single account, which takes the singular. */
const SINGLE_COUNT = 1;

/**
 * Sums up the accounts of the workspace, beside « Comptes connectés »: how many there are, and how
 * many need to be reconnected, as expired or expiring soon.
 *
 * @param states How the connection of each account of the workspace stands.
 * @returns Such as « 5 comptes, 1 à reconnecter », « 5 comptes connectés » or « Aucun compte
 *   connecté ».
 * @example formatAccountsSummary([{ kind: 'connected' }, { kind: 'expired' }]) // '2 comptes, 1 à reconnecter'
 */
export function formatAccountsSummary(states: readonly ConnectionState[] = []): string {
  const count = states.length;
  if (count === 0) {
    return ACCOUNTS_TEXTS.none;
  }
  const isSingle = count === SINGLE_COUNT;
  const noun = isSingle ? ACCOUNTS_TEXTS.account : ACCOUNTS_TEXTS.accounts;
  const toReconnectCount = states.filter(needsReconnection).length;
  if (toReconnectCount > 0) {
    return `${String(count)} ${noun}, ${String(toReconnectCount)} ${ACCOUNTS_TEXTS.toReconnect}`;
  }
  const connected = isSingle ? ACCOUNTS_TEXTS.connectedOne : ACCOUNTS_TEXTS.connectedMany;
  return `${String(count)} ${noun} ${connected}`;
}

/** Parameters of {@link formatPublishedLabel}. */
export interface FormatPublishedLabelParams {
  /** Current time; an invalid date counts as now. */
  now?: Date;
  /** IANA time zone of the user; Paris when missing or unknown. */
  timeZone?: string;
}

/**
 * Names the count of the posts published this month on an account, after the month of the user.
 *
 * @param params The current time and the time zone of the user.
 * @returns Such as « Publiées en déc. ».
 * @example formatPublishedLabel({ now: new Date('2026-12-05T09:00:00Z'), timeZone: 'Europe/Paris' })
 */
export function formatPublishedLabel({
  now = new Date(),
  timeZone,
}: FormatPublishedLabelParams = {}): string {
  const date = Number.isNaN(now.getTime()) ? new Date() : now;
  const month = new Intl.DateTimeFormat(APP_LOCALE, {
    ...SHORT_MONTH_FORMAT,
    timeZone: toUsableTimeZone(timeZone),
  }).format(date);
  return `${ACCOUNTS_TEXTS.publishedIn} ${month}`;
}

/**
 * Tells that an account was connected, at the end of the ConnectAccount dialog.
 *
 * @param network Network of the account connected, when known.
 * @returns Such as « Compte LinkedIn connecté », or « Compte connecté » without a known network.
 */
export function formatAddedTitle(network?: string): string {
  if (!isNetwork(network)) {
    return CONNECT_TEXTS.addedAlone;
  }
  return `${CONNECT_TEXTS.accountOf} ${NETWORKS[network].name} ${CONNECT_TEXTS.added}`;
}
