import { queryOptions } from '@tanstack/react-query';

import { apiClient } from './client';
import { MENTIONS_QUERY_KEY } from './constants';
import type { MentionListResponse } from './types';
import { readApiData } from './utils';

/** Parameters of {@link searchMentions} and {@link mentionsQueryOptions}. */
export interface SearchMentionsParams {
  /** Part of the name or of the handle, `@` included or not; blank for the first accounts. */
  query: string;
  /** Most accounts to read, from 1 to 100. */
  limit: number;
}

/**
 * Searches the accounts that a post may mention (`GET /mentions`): those whose name or handle
 * holds the query, whatever their case and accents, in the order of the directory of the
 * Simulator.
 *
 * @returns The accounts, each with its name, its handle and its network.
 * @throws {ApiError} 401 `invalid-access-token` once the renewal failed, 403 `no-workspace`, 422
 *   `invalid-request` for a limit out of range or a query over 100 characters, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function searchMentions({
  query,
  limit,
}: SearchMentionsParams): Promise<MentionListResponse> {
  return readApiData<MentionListResponse>(
    await apiClient.GET('/mentions', { params: { query: { q: query, limit } } }),
  );
}

/**
 * Query of the accounts to mention that answer a search.
 *
 * @returns The options of the query, for `useQuery`.
 */
export function mentionsQueryOptions({ query, limit }: SearchMentionsParams) {
  return queryOptions({
    queryKey: [MENTIONS_QUERY_KEY, query, limit],
    queryFn: () => searchMentions({ query, limit }),
  });
}
