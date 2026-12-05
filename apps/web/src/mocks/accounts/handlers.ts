import { isNetwork } from '@fanal/ui';
import { http, HttpResponse } from 'msw/http';

import { ACCOUNT_ID_PATTERN } from '../../router/constants';
import { MOCK_PROBLEMS } from '../auth/constants';
import { problemResponse, readJson } from '../auth/responses';
import { mockAuthState } from '../auth/state';
import { findMockCaller } from '../profile/utils';
import { apiUrl } from '../utils';
import {
  MOCK_ACCOUNT_PROBLEMS,
  MOCK_ACCOUNTS_PAGE,
  MOCK_CONNECTED_PARAMETER,
  MOCK_RECONNECTED_PARAMETER,
} from './constants';
import { findAccountUpdateIssues, updateMockAccount } from './settings';
import { mockAccountsState } from './state';
import { connectMockAccount, reconnectMockAccount, toAccountResponse } from './utils';

/** Parameters of {@link accountsPageOf}. */
interface AccountsPageOfParams {
  /** Parameter that names the account: `connecte` or `reconnecte`. */
  parameter: string;
  /** Id of the account connected or renewed. */
  accountId: string;
}

/**
 * Gives the address of the accounts page that the network sends the browser back to, on the
 * origin of the app.
 *
 * @param params The parameter and the account.
 * @returns Such as `http://localhost:5173/comptes?reconnecte=<id>`.
 */
function accountsPageOf({ parameter, accountId }: AccountsPageOfParams): string {
  const page = new URL(MOCK_ACCOUNTS_PAGE, globalThis.location.origin);
  page.searchParams.set(parameter, accountId);
  return page.href;
}

/**
 * Mocks of the routes of the social accounts, which behave as the API for the workspace of the
 * access token. Maison Lumen starts with the five accounts of the Main mockup, any other
 * workspace with none. A missing or unknown token answers 401.
 *
 * `POST /accounts/connect/{network}` plays the whole journey through the network at once: it
 * connects the account that the Simulator would grant, then answers the address of the accounts
 * page that the network would send the browser back to, on the origin of the app. The app
 * follows it without leaving the page, so that the session of the mocks stays.
 * `POST /accounts/{account_id}/reconnect` does the same for an account of the workspace, which
 * it renews for 60 days. `PATCH /accounts/{account_id}` changes the name in Fanal and the
 * settings of an account, with the checks of the API.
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
      now: Date.now(),
    });
    const url = accountsPageOf({ parameter: MOCK_CONNECTED_PARAMETER, accountId: account.id });
    return HttpResponse.json({ authorize_url: url });
  }),

  http.post(apiUrl('/accounts/{account_id}/reconnect'), ({ request, params }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const { workspace } = caller.account;
    if (workspace.role !== 'admin') {
      return problemResponse({ problem: MOCK_ACCOUNT_PROBLEMS.roleNotAllowed });
    }
    const { account_id: accountId } = params;
    const isAccountId = typeof accountId === 'string' && ACCOUNT_ID_PATTERN.test(accountId);
    if (!isAccountId) {
      return problemResponse({ problem: MOCK_ACCOUNT_PROBLEMS.invalidRequest });
    }
    const account = reconnectMockAccount({
      state: mockAccountsState,
      workspaceId: workspace.id,
      accountId,
      now: Date.now(),
    });
    if (!account) {
      return problemResponse({ problem: MOCK_ACCOUNT_PROBLEMS.accountNotFound });
    }
    const url = accountsPageOf({ parameter: MOCK_RECONNECTED_PARAMETER, accountId: account.id });
    return HttpResponse.json({ authorize_url: url });
  }),

  http.patch(apiUrl('/accounts/{account_id}'), async ({ request, params }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const { account_id: accountId } = params;
    const isAccountId = typeof accountId === 'string' && ACCOUNT_ID_PATTERN.test(accountId);
    if (!isAccountId) {
      return problemResponse({ problem: MOCK_ACCOUNT_PROBLEMS.invalidRequest });
    }
    const body = await readJson(request);
    const errors = findAccountUpdateIssues(body);
    if (errors.length > 0) {
      return problemResponse({ problem: MOCK_ACCOUNT_PROBLEMS.invalidRequest, errors });
    }
    const { workspace } = caller.account;
    if (workspace.role !== 'admin') {
      return problemResponse({ problem: MOCK_ACCOUNT_PROBLEMS.roleNotAllowed });
    }
    const account = updateMockAccount({
      state: mockAccountsState,
      workspaceId: workspace.id,
      accountId,
      body,
    });
    if (!account) {
      return problemResponse({ problem: MOCK_ACCOUNT_PROBLEMS.accountNotFound });
    }
    return HttpResponse.json(toAccountResponse(account));
  }),
];
