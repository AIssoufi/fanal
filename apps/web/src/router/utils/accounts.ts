import { ACCOUNT_ID_PATTERN, CONNECTION_FAILURES } from '../constants';
import type { AccountsSearch, ConnectionFailure } from '../types';

/**
 * Tells whether a value is a reason of a failed connection that the API writes.
 *
 * @param value Value of `?echec=`.
 * @returns Whether it is `refus`, `expire` or `erreur`.
 */
function isConnectionFailure(value: unknown): value is ConnectionFailure {
  return CONNECTION_FAILURES.some((failure) => failure === value);
}

/**
 * Tells whether a value is the id of an account, as the API writes it.
 *
 * @param value Value of `?connecte=` or `?reconnecte=`.
 * @returns Whether it is a UUID.
 */
function isAccountId(value: unknown): value is string {
  return typeof value === 'string' && ACCOUNT_ID_PATTERN.test(value);
}

/**
 * Reads the search parameters of the accounts page, where the network sends the browser back
 * after a connection: `?connecte=<id>` names the account connected, `?reconnecte=<id>` the
 * account renewed, `?echec=<reason>` tells why the connection failed. Anything else is left out;
 * an account connected wins over an account renewed, which wins over a reason.
 *
 * @param search Search parameters of the address, as the router parses them.
 * @returns The account connected or renewed, or the reason of the failure, or nothing.
 * @example parseAccountsSearch({ echec: 'refus' }) // { echec: 'refus' }
 */
export function parseAccountsSearch(search: Record<string, unknown>): AccountsSearch {
  const { connecte, reconnecte, echec } = search;
  if (isAccountId(connecte)) {
    return { connecte };
  }
  if (isAccountId(reconnecte)) {
    return { reconnecte };
  }
  return isConnectionFailure(echec) ? { echec } : {};
}
