import { QueryClient } from '@tanstack/react-query';

import { applyBrowserNetworkState } from './network';
import { shouldRetryRead, shouldShowServerErrorPage } from './utils';

/** Parameters of {@link createAppQueryClient}. */
export interface CreateAppQueryClientParams {
  /**
   * Wait before each new try of a failed read, in milliseconds. Tests set 0.
   *
   * @default the backoff of TanStack Query: 1 s, then twice as long each time
   */
  retryDelay?: number;
}

/**
 * Creates the client of the data layer, which caches the reads of the API, and starts its
 * network state from the one of the browser.
 *
 * - A read that fails on a server or network error is tried again twice; a client error (4xx)
 *   is not.
 * - A read that ends on a server error (5xx) with nothing to show is thrown to `AppErrorBoundary`,
 *   which shows the server error page. A refresh that fails keeps its earlier data, and other
 *   errors stay with the screen that reads.
 * - A change (mutation) is never thrown to that page, so that the user keeps what they typed:
 *   its screen tells the failure in a toast.
 * - While offline, reads and changes wait, and leave once the network is back.
 *
 * @param params Options of the client, for the tests.
 * @returns A new query client, to give to `QueryClientProvider`.
 */
export function createAppQueryClient({ retryDelay }: CreateAppQueryClientParams = {}): QueryClient {
  applyBrowserNetworkState();
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) => shouldRetryRead({ failureCount, error }),
        retryDelay,
        throwOnError: (error, query) =>
          shouldShowServerErrorPage({ error, hasData: query.state.data !== undefined }),
      },
    },
  });
}
