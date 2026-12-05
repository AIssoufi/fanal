import { isNetwork } from '@fanal/ui';
import { http, HttpResponse } from 'msw/http';

import { MOCK_PROBLEMS } from '../auth/constants';
import { problemResponse } from '../auth/responses';
import { mockAuthState } from '../auth/state';
import { findMockCaller } from '../profile/utils';
import { apiUrl } from '../utils';
import { MOCK_ACCOUNT_PROBLEMS, MOCK_ACCOUNTS_PAGE, MOCK_CONNECTED_PARAMETER } from './constants';
import { mockAccountsState } from './state';
import { connectMockAccount, toAccountResponse } from './utils';

/**
 * Mocks of the routes of the social accounts, which behave as the API for the workspace of the
 * access token. Maison Lumen starts with the five accounts of the Main mockup, any other
 * workspace with none. A missing or unknown token answers 401.
 *
 * `POST /accounts/connect/{network}` plays the whole journey through the network at once: it
 * connects the account that the Simulator would grant, then answers the address of the accounts
 * page that the network would send the browser back to, on the origin of the app. The app
 * follows it without leaving the page, so that the session of the mocks stays.
 */
export const accountHandlers = [
  http.get(apiUrl('/accounts'), ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const workspaceId = caller.account.workspace.id;
    const items = mockAccountsState.accounts
      .filter((account) => account.workspaceId === workspaceId)
      .map(toAccountResponse);
    return HttpResponse.json({ items });
  }),

  http.post(apiUrl('/accounts/connect/{network}'), ({ request, params }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const { network } = params;
    if (typeof network !== 'string' || !isNetwork(network)) {
      return problemResponse({ problem: MOCK_ACCOUNT_PROBLEMS.invalidRequest });
    }
    const { workspace } = caller.account;
    if (workspace.role !== 'admin') {
      return problemResponse({ problem: MOCK_ACCOUNT_PROBLEMS.roleNotAllowed });
    }
    const account = connectMockAccount({
      state: mockAccountsState,
      workspaceId: workspace.id,
      workspaceName: workspace.name,
      network,
    });
    const page = new URL(MOCK_ACCOUNTS_PAGE, globalThis.location.origin);
    page.searchParams.set(MOCK_CONNECTED_PARAMETER, account.id);
    return HttpResponse.json({ authorize_url: page.href });
  }),
];
