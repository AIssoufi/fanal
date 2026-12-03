import { MutationObserver, QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { createAppQueryClient } from '../api/queryClient';

/** Parameters of {@link startChange}. */
export interface StartChangeParams {
  /** Client that holds the change. */
  queryClient: QueryClient;
  /** Sends the change to the API: saved at once by default. */
  send?: () => Promise<unknown>;
}

/**
 * Starts a change (mutation), as a screen would. TanStack Query pauses it while offline, and
 * sends it once the network is back.
 *
 * @param params The client and how the API answers.
 * @returns A promise that settles, without rejecting, once the change is saved or refused.
 */
export function startChange({
  queryClient,
  send = () => Promise.resolve('saved'),
}: StartChangeParams): Promise<unknown> {
  const observer = new MutationObserver(queryClient, { mutationFn: send });
  return observer.mutate().catch(() => undefined);
}

/**
 * Creates the client of the data layer as the app does, but whose new tries of a failed read do
 * not wait, so that a test reaches the end of a failure at once.
 *
 * @returns A new query client.
 */
export function createTestQueryClient(): QueryClient {
  return createAppQueryClient({ retryDelay: 0 });
}

/** Props of the wrapper of {@link createQueryWrapper}. */
interface QueryWrapperProps {
  /** Tree that reads or changes data. */
  children?: ReactNode;
}

/**
 * Creates a wrapper that gives a query client to the tree it renders, for `renderHook` or
 * `render`.
 *
 * @param queryClient Client to give: a new test client by default.
 * @returns The wrapper component.
 */
export function createQueryWrapper(queryClient: QueryClient = createTestQueryClient()) {
  /**
   * Renders its children inside the data layer of the test.
   *
   * @returns The children with their query client.
   */
  function QueryWrapper({ children }: QueryWrapperProps) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return QueryWrapper;
}
