import { queryOptions } from '@tanstack/react-query';

import { apiClient } from './client';
import { ACCOUNTS_QUERY_KEY } from './constants';
import type { AccountListResponse } from './types';
import { readApiData } from './utils';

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
