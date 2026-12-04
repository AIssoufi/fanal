import { queryOptions } from '@tanstack/react-query';

import { apiClient } from './client';
import { CALENDAR_QUERY_KEY, POSTS_QUERY_KEY } from './constants';
import type { Network, PostListResponse } from './types';
import { readApiData } from './utils';

/** Period and networks of a calendar, as `GET /calendar` takes them. */
export interface CalendarFilters {
  /** Start of the period, included, with its offset, such as `2026-11-29T23:00:00Z`. */
  from: string;
  /** End of the period, excluded, with its offset; 62 days after `from` at most. */
  to: string;
  /** Networks to keep, a post going out on one of them at least; every network when empty. */
  networks?: readonly Network[];
}

/**
 * Reads the posts of the workspace planned in a period (`GET /calendar`), whatever their status,
 * the earliest first. A post without a date is never listed.
 *
 * @param filters The period and the networks.
 * @returns The posts of the period.
 * @throws {ApiError} 401 `invalid-access-token` once the renewal failed, 422 for a period that
 *   does not end after it starts, lasts more than 62 days or lacks its offset, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function listCalendar({
  from,
  to,
  networks = [],
}: CalendarFilters): Promise<PostListResponse> {
  return readApiData<PostListResponse>(
    await apiClient.GET('/calendar', {
      params: { query: { from, to, networks: [...networks] } },
    }),
  );
}

/**
 * Query of the posts of a period, cached by its filters under the key of the posts, so that a
 * change of a post reads it again.
 *
 * @param filters The period and the networks.
 * @returns The options of the query.
 * @example calendarQueryOptions({ from: '2026-11-29T23:00:00Z', to: '2027-01-03T23:00:00Z' })
 */
export function calendarQueryOptions(filters: CalendarFilters) {
  return queryOptions({
    queryKey: [POSTS_QUERY_KEY, CALENDAR_QUERY_KEY, filters] as const,
    queryFn: () => listCalendar(filters),
  });
}
