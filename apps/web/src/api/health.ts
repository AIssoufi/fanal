import { queryOptions } from '@tanstack/react-query';

import { API_BASE_URL } from './baseUrl';
import { apiClient } from './client';
import { HEALTH_QUERY_KEY } from './constants';
import type { HealthResponse } from './types';
import { readApiData } from './utils';

/** Parameters of {@link fetchHealth}. */
export interface FetchHealthParams {
  /** Signal that cancels the request, such as the one TanStack Query gives. */
  signal?: AbortSignal;
}

/**
 * Asks the API whether it runs (`GET /health`).
 *
 * @param params The signal that cancels the request.
 * @returns The health of the API.
 * @throws {ApiError} When the API answers with an error.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function fetchHealth({ signal }: FetchHealthParams = {}): Promise<HealthResponse> {
  return readApiData<HealthResponse>(await apiClient.GET('/health', { signal }));
}

/**
 * Writes the health of the API in the console of the browser, as the app starts: whoever opens
 * the developer tools sees at once which API the app calls and whether it answers. It never
 * throws, whatever the API answers.
 *
 * @returns Once the line is written.
 */
export async function logApiHealth(): Promise<void> {
  try {
    const { status } = await fetchHealth();
    console.info(`Fanal API ${API_BASE_URL}: ${status}`);
  } catch (error) {
    console.warn(`Fanal API ${API_BASE_URL} does not answer`, error);
  }
}

/** Query of the health of the API, which tells whether the API can be reached. */
export const healthQueryOptions = queryOptions({
  queryKey: HEALTH_QUERY_KEY,
  queryFn: ({ signal }) => fetchHealth({ signal }),
});
