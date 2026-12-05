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
 * Reads the search parameters of the accounts page, where the network sends the browser back
 * after a connection: `?connecte=<id>` names the account connected, `?echec=<reason>` tells why
 * the connection failed. Anything else is left out, and an account connected wins over a reason.
 *
 * @param search Search parameters of the address, as the router parses them.
 * @returns The account connected or the reason of the failure, or nothing.
 * @example parseAccountsSearch({ echec: 'refus' }) // { echec: 'refus' }
 */
export function parseAccountsSearch(search: Record<string, unknown>): AccountsSearch {
  const { connecte, echec } = search;
  const isAccountId = typeof connecte === 'string' && ACCOUNT_ID_PATTERN.test(connecte);
  if (isAccountId) {
    return { connecte };
  }
  return isConnectionFailure(echec) ? { echec } : {};
}
