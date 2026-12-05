import type { AccountResponse, Network } from '../../api/types';
import {
  MOCK_DEFAULT_HANDLE,
  MOCK_LINKEDIN_HANDLE,
  MOCK_NO_SETTINGS,
  MOCK_SOCIAL_ACCOUNTS,
  MOCK_TOKEN_LIFETIME_MS,
} from './constants';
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
  /** Time of the connection, in milliseconds since the epoch, which the token lasts from. */
  now: number;
}

/**
 * Gives the end of a token that the Simulator grants now.
 *
 * @param now Time of the grant, in milliseconds since the epoch.
 * @returns The end, 60 days later, in ISO 8601.
 */
function tokenEndFrom(now: number): string {
  return new Date(now + MOCK_TOKEN_LIFETIME_MS).toISOString();
}

/**
 * Connects the account that the Simulator grants to a workspace, as the API does: it renews the
 * account of the same network and handle, which keeps its name in Fanal and its settings, or
 * adds a new one, without activity nor settings yet. Either way its token lasts 60 days.
 *
 * @param params The state, the workspace, the network and the time.
 * @returns The account connected.
 */
export function connectMockAccount({
  state,
  workspaceId,
  workspaceName,
  network,
  now,
}: ConnectMockAccountParams): MockSocialAccount {
  const handle = simulatedHandle({ network, name: workspaceName });
  const known = state.accounts.find(
    (account) =>
      account.workspaceId === workspaceId &&
      account.network === network &&
      account.handle === handle,
  );
  if (known) {
    known.status = 'connected';
    known.expires_at = tokenEndFrom(now);
    return known;
  }
  const account: MockSocialAccount = {
    id: crypto.randomUUID(),
    workspaceId,
    network,
    display_name: workspaceName,
    handle,
    status: 'connected',
    expires_at: tokenEndFrom(now),
    published_this_month: 0,
    scheduled: 0,
    settings: { ...MOCK_NO_SETTINGS, slots: [] },
  };
  state.accounts.push(account);
  return account;
}

/** Parameters of {@link reconnectMockAccount}. */
export interface ReconnectMockAccountParams {
  /** State of the mocks of the accounts, which the reconnection changes. */
  state: MockAccountsState;
  /** Id of the workspace of the admin. */
  workspaceId: string;
  /** Id of the account to reconnect. */
  accountId: string;
  /** Time of the reconnection, in milliseconds since the epoch, which the token lasts from. */
  now: number;
}

/**
 * Renews the token of an account of a workspace, as a reconnection through the Simulator does:
 * the account keeps its name, its handle and its activity, and is connected for 60 days.
 *
 * @param params The state, the workspace, the account and the time.
 * @returns The account renewed, or `undefined` when the workspace has no connected account of
 *   that id.
 */
export function reconnectMockAccount({
  state,
  workspaceId,
  accountId,
  now,
}: ReconnectMockAccountParams): MockSocialAccount | undefined {
  const account = findLiveMockAccount({ state, workspaceId, accountId });
  if (!account) {
    return undefined;
  }
  account.status = 'connected';
  account.expires_at = tokenEndFrom(now);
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
    expires_at: account.expires_at,
    published_this_month: account.published_this_month,
    scheduled: account.scheduled,
    settings: { ...account.settings, slots: [...account.settings.slots] },
  };
}

/** Parameters of {@link listMockAccounts}. */
export interface ListMockAccountsParams {
  /** State of the mocks of the accounts. */
  state: MockAccountsState;
  /** Id of the workspace of the caller. */
  workspaceId: string;
}

/**
 * Lists the accounts of a workspace as `GET /accounts` does: without the disconnected ones.
 *
 * @param params The state and the workspace.
 * @returns The accounts, in the order they were connected.
 */
export function listMockAccounts({ state, workspaceId }: ListMockAccountsParams) {
  return state.accounts.filter((account) => {
    const isOfWorkspace = account.workspaceId === workspaceId;
    return isOfWorkspace && account.status !== 'disconnected';
  });
}

/** Parameters of {@link findLiveMockAccount}. */
export interface FindLiveMockAccountParams extends ListMockAccountsParams {
  /** Id of the account. */
  accountId: string;
}

/**
 * Finds an account of a workspace as the routes of the API on one account do: a disconnected
 * one is not found.
 *
 * @param params The state, the workspace and the account.
 * @returns The account, or `undefined` when the workspace has no connected account of that id.
 */
export function findLiveMockAccount({
  state,
  workspaceId,
  accountId,
}: FindLiveMockAccountParams): MockSocialAccount | undefined {
  return listMockAccounts({ state, workspaceId }).find(({ id }) => id === accountId);
}

/** Parameters of {@link listMockPostAccounts}. */
export interface ListMockPostAccountsParams extends ListMockAccountsParams {
  /** Networks of a post of the mocks, which names one account of its workspace on each. */
  networks: readonly Network[];
}

/**
 * Finds the accounts of a post of the mocks, which names them by network: one per network in a
 * workspace of the mocks. A disconnected account, or one of another workspace, is left out.
 *
 * @param params The state, the workspace and the networks of the post.
 * @returns The connected accounts of the post, in the order of its networks.
 */
export function listMockPostAccounts({
  state,
  workspaceId,
  networks,
}: ListMockPostAccountsParams): MockSocialAccount[] {
  return networks.flatMap((network) => {
    const accountId = MOCK_SOCIAL_ACCOUNTS[network];
    const account = findLiveMockAccount({ state, workspaceId, accountId });
    return account ? [account] : [];
  });
}
