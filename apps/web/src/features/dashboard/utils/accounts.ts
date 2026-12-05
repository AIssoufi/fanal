import type { AccountResponse } from '../../../api/types';
import { formatCount } from '../../stats/utils/figures';
import { NETWORKS } from '@fanal/ui';
import {
  formatExpiryDelay,
  needsReconnection,
  readConnectionState,
} from '../../accounts/utils/expiry';
import type { ConnectionState } from '../../accounts/types';
import { DASHBOARD_TEXTS } from '../constants/texts';

/** Leading at sign of a handle, which the Dashboard mockup leaves out: « lumen.atelier ». */
const HANDLE_PREFIX = /^@/u;

/** Rules of the plural in French, which writes 0 and 1 in the singular. */
const pluralRules = new Intl.PluralRules('fr-FR');

/** An account of the workspace, with how its connection stands now. */
export interface AccountWithState {
  /** The account. */
  account: AccountResponse;
  /** How its connection stands. */
  state: ConnectionState;
}

/** Accounts of the « Comptes » card. */
export interface DashboardAccounts {
  /** Accounts that ask to be reconnected, in the order of the list. */
  alerts: AccountWithState[];
  /** Accounts connected and up to date. */
  upToDate: number;
}

/** Parameters of {@link sortDashboardAccounts}. */
export interface SortDashboardAccountsParams {
  /** Accounts of the workspace, as `GET /accounts` lists them; none when missing. */
  accounts?: readonly AccountResponse[] | null;
  /** Current time. */
  now: Date;
  /** IANA time zone of the user, whose calendar counts the days left. */
  timeZone: string;
}

/**
 * Sorts the accounts of the workspace for the « Comptes » card: those that expired or expire
 * within a week, then the number of the others. A disconnected account is left out.
 *
 * @param params The accounts, the time and the time zone.
 * @returns The accounts to reconnect and the number of those up to date.
 */
export function sortDashboardAccounts({
  accounts,
  now,
  timeZone,
}: SortDashboardAccountsParams): DashboardAccounts {
  const states = (accounts ?? [])
    .filter((account) => account.status !== 'disconnected')
    .map((account) => ({ account, state: readConnectionState({ account, now, timeZone }) }));
  const alerts = states.filter(({ state }) => needsReconnection(state));
  return { alerts, upToDate: states.length - alerts.length };
}

/**
 * Names an account as the Dashboard mockup does: its network, then its handle without the at
 * sign, or its name without a handle.
 *
 * @param account The account.
 * @returns « TikTok lumen.atelier », or « TikTok » without a handle nor a name.
 */
export function nameAccount(
  account: Pick<AccountResponse, 'network' | 'handle' | 'display_name'>,
): string {
  const network = NETWORKS[account.network].name;
  const handle = account.handle.trim().replace(HANDLE_PREFIX, '');
  const name = handle === '' ? account.display_name.trim() : handle;
  return name === '' ? network : `${network} ${name}`;
}

/**
 * Writes the alert of an account to reconnect, before « Reconnecter ».
 *
 * @param params The account and how its connection stands.
 * @returns « La connexion au compte TikTok lumen.atelier expire dans 5 jours. », « … expire
 *   demain. », or « … a expiré. ».
 */
export function formatReconnectAlert({ account, state }: AccountWithState): string {
  const start = `${DASHBOARD_TEXTS.connectionOf} ${nameAccount(account)}`;
  if (state.kind === 'expiring') {
    return `${start} ${DASHBOARD_TEXTS.expires} ${formatExpiryDelay(state.days)}.`;
  }
  return `${start} ${DASHBOARD_TEXTS.expired}.`;
}

/**
 * Writes the alert of an account to reconnect as a phone shows it, by its network alone.
 *
 * @param params The account and how its connection stands.
 * @returns « TikTok : la connexion expire dans 5 jours. », or « TikTok : la connexion a expiré. ».
 */
export function formatShortReconnectAlert({ account, state }: AccountWithState): string {
  const start = `${NETWORKS[account.network].name}${DASHBOARD_TEXTS.networkSeparator}${DASHBOARD_TEXTS.connection}`;
  if (state.kind === 'expiring') {
    return `${start} ${DASHBOARD_TEXTS.expires} ${formatExpiryDelay(state.days)}.`;
  }
  return `${start} ${DASHBOARD_TEXTS.expired}.`;
}

/** Parameters of {@link formatUpToDateLine}. */
export interface FormatUpToDateLineParams {
  /** Accounts connected and up to date. */
  upToDate: number;
  /** Whether accounts to reconnect show above the line. */
  hasAlerts: boolean;
}

/**
 * Writes the line under the accounts to reconnect, or in their place.
 *
 * @param params The number of accounts up to date and whether accounts ask to be reconnected.
 * @returns « 4 autres comptes connectés et à jour. », « 5 comptes connectés et à jour. », « Aucun
 *   compte connecté. », or an empty text when every account asks to be reconnected.
 */
export function formatUpToDateLine({ upToDate, hasAlerts }: FormatUpToDateLineParams): string {
  const hasAccounts = Number.isInteger(upToDate) && upToDate > 0;
  if (!hasAccounts) {
    return hasAlerts ? '' : DASHBOARD_TEXTS.noAccount;
  }
  const isSingular = pluralRules.select(upToDate) === 'one';
  const others = isSingular
    ? DASHBOARD_TEXTS.otherAccountUpToDate
    : DASHBOARD_TEXTS.otherAccountsUpToDate;
  const all = isSingular ? DASHBOARD_TEXTS.accountUpToDate : DASHBOARD_TEXTS.accountsUpToDate;
  return `${formatCount(upToDate)} ${hasAlerts ? others : all}`;
}

/**
 * Tells whether the workspace publishes on TikTok, for the tip of a short video.
 *
 * @param accounts Accounts of the workspace; none when missing.
 * @returns Whether one of them is a TikTok account still connected.
 */
export function hasTikTokAccount(accounts: readonly AccountResponse[] | null | undefined): boolean {
  return (accounts ?? []).some(
    (account) => account.network === 'tiktok' && account.status === 'connected',
  );
}
