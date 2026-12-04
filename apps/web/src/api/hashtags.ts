import { queryOptions } from '@tanstack/react-query';

import { apiClient } from './client';
import { HASHTAGS_QUERY_KEY } from './constants';
import type { HashtagListResponse } from './types';
import { readApiData } from './utils';

/**
 * Reads the hashtags that the posts of the workspace use (`GET /hashtags`), in their text or
 * their thread: the most used first, then in alphabetical order.
 *
 * @param limit Most hashtags to read, from 1 to 100.
 * @returns The hashtags, each with the number of posts that use it.
 * @throws {ApiError} 401 `invalid-access-token` once the renewal failed, 403 `no-workspace`, 422
 *   `invalid-request` for a limit out of range, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function listHashtags(limit: number): Promise<HashtagListResponse> {
  return readApiData<HashtagListResponse>(
    await apiClient.GET('/hashtags', { params: { query: { limit } } }),
  );
}

/**
 * Query of the hashtags of the team, read again each time a screen needs them, since each saved
 * post may change them.
 *
 * @param limit Most hashtags to read.
 * @returns The options of the query, for `useQuery`.
 */
export function hashtagsQueryOptions(limit: number) {
  return queryOptions({
    queryKey: [HASHTAGS_QUERY_KEY, limit],
    queryFn: () => listHashtags(limit),
  });
}
