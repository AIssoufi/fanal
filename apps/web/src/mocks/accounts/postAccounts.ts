import type { Network } from '../../api/types';
import type { MockSocialAccount } from './types';
import { listMockAccounts, type ListMockAccountsParams } from './utils';

/**
 * Tells whether an account is still one of its workspace: connected or expired, not disconnected,
 * as the API sees it when a post names it.
 *
 * @param account Account of the mocks.
 * @returns Whether a post may go out on it.
 */
function isLiveAccount(account: MockSocialAccount): boolean {
  return account.status !== 'disconnected';
}

/** Parameters of {@link findMockNetworkAccount}. */
export interface FindMockNetworkAccountParams extends ListMockAccountsParams {
  /** Network that a post of the workspace names the account by. */
  network: Network;
}

/**
 * Finds the account that a post of a workspace goes out on for one network, since the posts of
 * the mocks name their accounts by network: Maison Lumen with its five accounts, a workspace
 * created during the session with those that the Simulator connected to it. A connected account
 * comes first, the first one connected when there are several; otherwise the first disconnected
 * one, which a post published on it still shows.
 *
 * @param params The state, the workspace and the network.
 * @returns The account, or `undefined` when the workspace never had one on that network.
 * @example findMockNetworkAccount({ state: mockAccountsState, workspaceId, network: 'x' })
 */
export function findMockNetworkAccount({
  state,
  workspaceId,
  network,
}: FindMockNetworkAccountParams): MockSocialAccount | undefined {
  const onNetwork = state.accounts.filter(
    (account) => account.workspaceId === workspaceId && account.network === network,
  );
  return onNetwork.find(isLiveAccount) ?? onNetwork[0];
}

/** Parameters of {@link listMockPostAccounts}. */
export interface ListMockPostAccountsParams extends ListMockAccountsParams {
  /** Networks of a post of the mocks, which names one account of its workspace on each. */
  networks: readonly Network[];
}

/**
 * Finds the accounts of a post of the mocks, which names them by network: the first account of
 * its workspace on each, as {@link findMockNetworkAccount} gives it. A disconnected account, or
 * one of another workspace, is left out.
 *
 * @param params The state, the workspace and the networks of the post.
 * @returns The accounts of the post that are not disconnected, in the order of its networks.
 * @example listMockPostAccounts({ state: mockAccountsState, workspaceId, networks: ['x'] })
 */
export function listMockPostAccounts({
  state,
  workspaceId,
  networks,
}: ListMockPostAccountsParams): MockSocialAccount[] {
  const accounts = listMockAccounts({ state, workspaceId });
  return networks.flatMap((network) => {
    const account = accounts.find((candidate) => candidate.network === network);
    return account ? [account] : [];
  });
}
