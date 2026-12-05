import type { AccountResponse, Network } from '../api/types';
import { MOCK_ACCOUNTS } from '../mocks/accounts/constants';

/**
 * Gives the account of Maison Lumen on a network, as the mocks start: the Facebook page asks a
 * review of the editors, the others none.
 *
 * @param network Network of the account.
 * @returns The account of the mocks.
 */
export function mockAccountOn(network: Network): AccountResponse {
  const account = MOCK_ACCOUNTS.find((candidate) => candidate.network === network);
  if (!account) {
    throw new Error(`The mocks lack the ${network} account.`);
  }
  return account;
}
