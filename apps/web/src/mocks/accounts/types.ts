import type { AccountResponse } from '../../api/types';

/** Social account of the mocks: the account as the API answers it, with its workspace. */
export interface MockSocialAccount extends AccountResponse {
  /** Id of the workspace that the account is connected to. */
  workspaceId: string;
}

/** State of the mocks of the social accounts. */
export interface MockAccountsState {
  /** Accounts of every workspace, in the order they were connected. */
  accounts: MockSocialAccount[];
}
