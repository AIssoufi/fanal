import { MOCK_WORKSPACE_ID } from '../posts/constants';
import { MOCK_ACCOUNTS } from './constants';
import type { MockAccountsState, MockSocialAccount } from './types';

/**
 * Returns the accounts of the mocks as they start: the five of Maison Lumen, of the Main mockup.
 *
 * @returns New copies of the accounts, which the handlers may change.
 */
function seedAccounts(): MockSocialAccount[] {
  return MOCK_ACCOUNTS.map((account) => ({ ...account, workspaceId: MOCK_WORKSPACE_ID }));
}

/**
 * State of the mocks of the social accounts, shared by their handlers. It lives as long as the
 * page: a reload forgets the accounts connected since.
 */
export const mockAccountsState: MockAccountsState = { accounts: seedAccounts() };

/** Puts the accounts of the mocks back as they start, between two tests. */
export function resetMockAccounts(): void {
  mockAccountsState.accounts = seedAccounts();
}
