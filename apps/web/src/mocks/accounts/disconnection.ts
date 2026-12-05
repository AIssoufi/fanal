import type { MockAccountsState, MockSocialAccount } from './types';
import { findLiveMockAccount } from './utils';

/** Parameters of {@link disconnectMockAccount}. */
export interface DisconnectMockAccountParams {
  /** State of the mocks of the accounts, which the disconnection changes. */
  state: MockAccountsState;
  /** Id of the workspace of the admin. */
  workspaceId: string;
  /** Id of the account to disconnect. */
  accountId: string;
}

/**
 * Disconnects an account of a workspace, as `DELETE /accounts/{account_id}` of the API does: it
 * forgets its token and leaves the list, with no scheduled post left. It keeps its name in Fanal,
 * its settings and its past activity, which a new connection of the same handle brings back.
 *
 * @param params The state, the workspace and the account.
 * @returns The account disconnected, or `undefined` when the workspace has no connected account
 *   of that id.
 */
export function disconnectMockAccount({
  state,
  workspaceId,
  accountId,
}: DisconnectMockAccountParams): MockSocialAccount | undefined {
  const account = findLiveMockAccount({ state, workspaceId, accountId });
  if (!account) {
    return undefined;
  }
  account.status = 'disconnected';
  account.expires_at = null;
  account.scheduled = 0;
  return account;
}
