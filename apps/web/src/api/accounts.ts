import { queryOptions } from '@tanstack/react-query';

import { apiClient } from './client';
import { ACCOUNTS_QUERY_KEY } from './constants';
import type {
  AccountListResponse,
  AccountResponse,
  AccountUpdateRequest,
  AuthorizationResponse,
  Network,
} from './types';
import { ensureApiSuccess, readApiData } from './utils';

/**
 * Reads the social accounts of the workspace (`GET /accounts`), whatever their status, in the
 * order of the networks, then by name.
 *
 * @returns The accounts, without their tokens.
 * @throws {ApiError} 401 `invalid-access-token` once the renewal failed, 403 `no-workspace`, or a
 *   5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function listAccounts(): Promise<AccountListResponse> {
  return readApiData<AccountListResponse>(await apiClient.GET('/accounts'));
}

/**
 * Query of the social accounts of the workspace.
 *
 * @returns The options of the query, for `useQuery` or a route loader.
 */
export function accountsQueryOptions() {
  return queryOptions({ queryKey: ACCOUNTS_QUERY_KEY, queryFn: listAccounts });
}

/**
 * Starts connecting a new account of a network to the workspace (`POST /accounts/connect/{network}`),
 * with OAuth and PKCE: the browser then goes to the address it answers, and the network sends it
 * back to `/comptes` of the app, with the account connected or the reason it failed.
 *
 * @param network Network of the account to connect.
 * @returns The address of the authorization page of the network.
 * @throws {ApiError} 401 `invalid-access-token` once the renewal failed, 403 `role-not-allowed`
 *   for an editor or a viewer, 403 `no-workspace`, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function connectAccount(network: Network): Promise<AuthorizationResponse> {
  return readApiData<AuthorizationResponse>(
    await apiClient.POST('/accounts/connect/{network}', { params: { path: { network } } }),
  );
}

/**
 * Starts renewing the token of an account of the workspace, such as one that expires
 * (`POST /accounts/{account_id}/reconnect`): the browser then goes to the address it answers, and
 * the network sends it back to `/comptes?reconnecte=<id>` of the app, or with the reason it failed.
 *
 * @param accountId Id of the account to reconnect.
 * @returns The address of the authorization page of its network.
 * @throws {ApiError} 401 `invalid-access-token` once the renewal failed, 403 `role-not-allowed`
 *   for an editor or a viewer, 403 `no-workspace`, 404 `account-not-found` for an account gone or
 *   of another workspace, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function reconnectAccount(accountId: string): Promise<AuthorizationResponse> {
  return readApiData<AuthorizationResponse>(
    await apiClient.POST('/accounts/{account_id}/reconnect', {
      params: { path: { account_id: accountId } },
    }),
  );
}

/** Parameters of {@link updateAccount}. */
export interface UpdateAccountParams {
  /** Id of the account to change. */
  accountId: string;
  /** Name in Fanal and settings to change; a field left out keeps its value. */
  changes: AccountUpdateRequest;
}

/**
 * Changes the name in Fanal and the settings of a social account of the workspace
 * (`PATCH /accounts/{account_id}`), as an admin: the slots come back sorted, each once, and the
 * name and the signature without their surrounding blanks.
 *
 * @param params The account and its changes.
 * @returns The account, changed, with its activity.
 * @throws {ApiError} 401 `invalid-access-token` once the renewal failed, 403 `role-not-allowed`
 *   for an editor or a viewer, 403 `no-workspace`, 404 `account-not-found` for an account gone,
 *   disconnected or of another workspace, 422 for a blank name, a slot that is not `HH:MM`, more
 *   than 12 slots or a signature over 200 characters, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function updateAccount({
  accountId,
  changes,
}: UpdateAccountParams): Promise<AccountResponse> {
  return readApiData<AccountResponse>(
    await apiClient.PATCH('/accounts/{account_id}', {
      params: { path: { account_id: accountId } },
      body: changes,
    }),
  );
}

/**
 * Disconnects a social account of the workspace (`DELETE /accounts/{account_id}`), as an admin:
 * Fanal forgets its token and lists it no more. Its targets not yet published leave their posts,
 * and its scheduled or failed posts go back to the drafts; its targets published stay.
 *
 * @param accountId Id of the account.
 * @throws {ApiError} 401 `invalid-access-token` once the renewal failed, 403 `role-not-allowed`
 *   for an editor or a viewer, 403 `no-workspace`, 404 `account-not-found` for an account gone,
 *   disconnected already or of another workspace, 422 for an id that is not a UUID, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function disconnectAccount(accountId: string): Promise<void> {
  ensureApiSuccess(
    await apiClient.DELETE('/accounts/{account_id}', {
      params: { path: { account_id: accountId } },
    }),
  );
}
