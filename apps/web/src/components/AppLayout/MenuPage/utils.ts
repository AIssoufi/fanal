import type { AccountResponse, Role } from '../../../api/types';
import { ROLE_LABELS } from '../../../constants/roles';
import { needsReconnection, readConnectionState } from '../../../features/accounts/utils/expiry';
import { isName } from '../utils';
import { PRODUCT_NAME } from '../constants';
import { ALERT_LABELS, MENU_TEXTS } from './constants';

/** Parameters of {@link countAccountsToReconnect}. */
export interface CountAccountsToReconnectParams {
  /** Accounts of the workspace, as `GET /accounts` lists them; none when missing. */
  accounts?: readonly AccountResponse[] | null;
  /** Current time. */
  now: Date;
  /** IANA time zone of the user, whose calendar counts the days left. */
  timeZone: string;
}

/**
 * Counts the accounts that ask to be reconnected, expired or expiring within a week, as the
 * dashboard and the Accounts screen tell them; a disconnected account is left out.
 *
 * @returns The number of accounts to reconnect.
 * @example countAccountsToReconnect({ accounts, now: new Date(), timeZone: 'Europe/Paris' }) // 1
 */
export function countAccountsToReconnect({
  accounts,
  now,
  timeZone,
}: CountAccountsToReconnectParams): number {
  return (accounts ?? []).filter((account) => {
    const isDisconnected = account.status === 'disconnected';
    return !isDisconnected && needsReconnection(readConnectionState({ account, now, timeZone }));
  }).length;
}

/**
 * Writes the badge of the accounts to reconnect.
 *
 * @param count Number of accounts to reconnect.
 * @returns « 1 alerte », « 2 alertes », or `undefined` without any, or for a count that is no
 *   whole number above zero.
 * @example formatAlertCount(1) // '1 alerte'
 */
export function formatAlertCount(count: number): string | undefined {
  const isCount = Number.isInteger(count) && count > 0;
  if (!isCount) {
    return undefined;
  }
  const noun = count === 1 ? ALERT_LABELS.one : ALERT_LABELS.many;
  return `${String(count)} ${noun}`;
}

/** Parameters of {@link formatProfileMeta}. */
export interface FormatProfileMetaParams {
  /** Name of the workspace, such as "Maison Lumen". */
  workspaceName?: string;
  /** Role of the user in the workspace. */
  role?: Role;
}

/**
 * Writes the line under the name of the user on the profile card of the menu.
 *
 * @returns « Maison Lumen · Administrateur », either part alone, or `undefined` without both.
 * @example formatProfileMeta({ workspaceName: 'Maison Lumen', role: 'admin' })
 */
export function formatProfileMeta({
  workspaceName,
  role,
}: FormatProfileMetaParams): string | undefined {
  const isKnownRole = role !== undefined && Object.hasOwn(ROLE_LABELS, role);
  const parts = [
    isName(workspaceName) ? workspaceName.trim() : undefined,
    isKnownRole ? ROLE_LABELS[role] : undefined,
  ].filter((part) => part !== undefined);
  return parts.length > 0 ? parts.join(MENU_TEXTS.separator) : undefined;
}

/**
 * Writes the version line at the bottom of the menu.
 *
 * @param version Version of the app, such as "0.1.0".
 * @returns « Fanal 0.1.0 · Démo technique », or « Fanal · Démo technique » without a version.
 * @example formatVersionLine('0.1.0') // 'Fanal 0.1.0 · Démo technique'
 */
export function formatVersionLine(version: string): string {
  const product = version.trim() === '' ? PRODUCT_NAME : `${PRODUCT_NAME} ${version.trim()}`;
  return `${product}${MENU_TEXTS.separator}${MENU_TEXTS.demo}`;
}
