import type { AccountResponse, Network } from '../../api/types';
import { MOCK_DEFAULT_HANDLE, MOCK_LINKEDIN_HANDLE } from './constants';
import type { MockAccountsState, MockSocialAccount } from './types';

/** Diacritics that the normalization of a name splits from their letters. */
const DIACRITICS = /\p{Diacritic}/gu;

/** What a handle leaves out of the name of the account. */
const NOT_HANDLE_CHARACTERS = /[^a-z0-9]/g;

/** Parameters of {@link simulatedHandle}. */
export interface SimulatedHandleParams {
  /** Network of the account. */
  network: Network;
  /** Name of the account, the one of the workspace. */
  name: string;
}

/**
 * Makes the handle of an account that the Simulator grants, as the API does: « Page entreprise »
 * on LinkedIn, elsewhere the name without accents, spaces nor signs after an at sign.
 *
 * @param params The network and the name of the account.
 * @returns The handle, such as `@maisonlumen`; `@fanal` for a name without letters nor digits.
 * @example
 *   simulatedHandle({ network: 'x', name: 'Éclat d’Été' }); // '@eclatdete'
 */
export function simulatedHandle({ network, name }: SimulatedHandleParams): string {
  if (network === 'linkedin') {
    return MOCK_LINKEDIN_HANDLE;
  }
  const slug = name
    .normalize('NFKD')
    .replace(DIACRITICS, '')
    .toLowerCase()
    .replace(NOT_HANDLE_CHARACTERS, '');
  return slug === '' ? MOCK_DEFAULT_HANDLE : `@${slug}`;
}

/** Parameters of {@link connectMockAccount}. */
export interface ConnectMockAccountParams {
  /** State of the mocks of the accounts, which the connection changes. */
  state: MockAccountsState;
  /** Id of the workspace of the admin. */
  workspaceId: string;
  /** Name of the workspace, which the account takes, as the Simulator grants it. */
  workspaceName: string;
  /** Network of the account. */
  network: Network;
}

/**
 * Connects the account that the Simulator grants to a workspace, as the API does: it renews the
 * account of the same network and handle, or adds a new one, without activity yet.
 *
 * @param params The state, the workspace and the network.
 * @returns The account connected.
 */
export function connectMockAccount({
  state,
  workspaceId,
  workspaceName,
  network,
}: ConnectMockAccountParams): MockSocialAccount {
  const handle = simulatedHandle({ network, name: workspaceName });
  const known = state.accounts.find(
    (account) =>
      account.workspaceId === workspaceId &&
      account.network === network &&
      account.handle === handle,
  );
  if (known) {
    known.display_name = workspaceName;
    known.status = 'connected';
    return known;
  }
  const account: MockSocialAccount = {
    id: crypto.randomUUID(),
    workspaceId,
    network,
    display_name: workspaceName,
    handle,
    status: 'connected',
    published_this_month: 0,
    scheduled: 0,
  };
  state.accounts.push(account);
  return account;
}

/**
 * Returns an account of the mocks as the API answers it.
 *
 * @param account Account of the mocks.
 * @returns The account without its workspace.
 */
export function toAccountResponse(account: MockSocialAccount): AccountResponse {
  return {
    id: account.id,
    network: account.network,
    display_name: account.display_name,
    handle: account.handle,
    status: account.status,
    published_this_month: account.published_this_month,
    scheduled: account.scheduled,
  };
}
