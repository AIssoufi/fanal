import { onlineManager, type QueryClient } from '@tanstack/react-query';

import { ApiError } from './ApiError';
import { healthQueryOptions } from './health';

/**
 * Reads whether the browser has a network. Only an explicit `false` counts as offline, so a
 * browser that does not tell is taken as online.
 *
 * @returns Whether the browser is online.
 */
export function readIsOnline(): boolean {
  // Typed as a boolean, but read from the browser: compare it as an unknown value.
  const reportedOnline: unknown = navigator.onLine;
  return reportedOnline !== false;
}

/**
 * Starts the network state of TanStack Query from the one of the browser. Its own listener only
 * follows the `online` and `offline` events, so a page opened without a network would otherwise
 * count as online, and send requests that cannot leave.
 */
export function applyBrowserNetworkState(): void {
  onlineManager.setOnline(readIsOnline());
}

/**
 * Checks whether the API can be reached, even while the browser says it is offline, and puts the
 * app back online when it can: the paused reads and changes then leave. Any answer of the API
 * counts, an error status too, since the request went through; only a request that cannot leave
 * keeps the app offline.
 *
 * @param queryClient Client of the app, whose network state changes.
 * @returns Whether the API answered.
 */
export async function reconnectIfApiAnswers(queryClient: QueryClient): Promise<boolean> {
  try {
    await queryClient.query({
      ...healthQueryOptions,
      networkMode: 'always',
      retry: false,
      staleTime: 0,
    });
  } catch (error) {
    const hasApiAnswered = error instanceof ApiError;
    if (!hasApiAnswered) {
      return false;
    }
  }
  onlineManager.setOnline(true);
  return true;
}
