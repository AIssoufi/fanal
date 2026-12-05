import { queryOptions } from '@tanstack/react-query';

import { apiClient } from './client';
import { STATS_QUERY_KEY } from './constants';
import type { StatsPeriod, StatsResponse } from './types';
import { readApiData } from './utils';

/**
 * Reads the statistics of the workspace over a period (`GET /stats`), which ends on the last day
 * collected, the day before in UTC: the key figures, the interactions bar by bar, the three most
 * engaging posts and one row per network.
 *
 * @param period `7d`, `30d` or `90d`.
 * @returns The statistics of the period.
 * @throws {ApiError} 401 `invalid-access-token` once the renewal failed, 403 `no-workspace`, 422
 *   `invalid-request` for an unknown period, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function getStats(period: StatsPeriod): Promise<StatsResponse> {
  return readApiData<StatsResponse>(
    await apiClient.GET('/stats', { params: { query: { period } } }),
  );
}

/**
 * Query of the statistics of a period.
 *
 * @param period `7d`, `30d` or `90d`.
 * @returns The options of the query, for `useQuery` or a loader.
 */
export function statsQueryOptions(period: StatsPeriod) {
  return queryOptions({
    queryKey: [STATS_QUERY_KEY, period],
    queryFn: () => getStats(period),
  });
}
