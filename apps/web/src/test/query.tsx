import {
  MutationObserver,
  QueryClientProvider,
  type Mutation,
  type QueryClient,
} from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { createAppQueryClient } from '../api/queryClient';
import { SETTLE_POLL_MS, SETTLE_TIMEOUT_MS } from './constants';

/**
 * Timer of the environment, kept when the module loads: a test may leave the fake timers of
 * Vitest on, which would freeze a wait on the global `setTimeout`.
 */
const realSetTimeout = globalThis.setTimeout.bind(globalThis);

/** Clock of the environment, kept when the module loads, for the same reason. */
const realNow = Date.now.bind(Date);

/** Clients that {@link createTestQueryClient} created since the last {@link settleTestQueryClients}. */
const testQueryClients = new Set<QueryClient>();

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
 * not wait, so that a test reaches the end of a failure at once. The client is kept until the end
 * of the test, when {@link settleTestQueryClients} lets its requests finish.
 *
 * @returns A new query client.
 */
export function createTestQueryClient(): QueryClient {
  const queryClient = createAppQueryClient({ retryDelay: 0 });
  testQueryClients.add(queryClient);
  return queryClient;
}

/**
 * Tells whether a change is being sent to the API. A change paused while offline waits for the
 * network, not for an answer, so it is not on its way.
 *
 * @param mutation Change to look at.
 * @returns Whether the change waits for the answer of the API.
 */
function isChangeOnItsWay({ state }: Mutation): boolean {
  const isPending = state.status === 'pending';
  return isPending && !state.isPaused;
}

/**
 * Tells whether a client still has a request on its way to the API: a read being fetched, or a
 * change being sent. A read paused while offline does not count as fetching.
 *
 * @param queryClient Client to look at.
 * @returns Whether a read or a change of the client waits for an answer.
 */
function hasRequestOnItsWay(queryClient: QueryClient): boolean {
  const isReading = queryClient.isFetching() > 0;
  const isSending = queryClient.getMutationCache().getAll().some(isChangeOnItsWay);
  return isReading || isSending;
}

/**
 * Waits for a while on the real timer, even when a test left the fake timers on.
 *
 * @param ms Duration of the wait, in milliseconds.
 * @returns A promise that settles once the time has passed.
 */
function pause(ms: number): Promise<void> {
  return new Promise((resolve) => {
    realSetTimeout(resolve, ms);
  });
}

/** Parameters of {@link settleTestQueryClients}. */
export interface SettleTestQueryClientsParams {
  /**
   * Longest wait, in milliseconds: {@link SETTLE_TIMEOUT_MS} by default. Zero, a negative value
   * or `NaN` waits for nothing.
   */
  timeoutMs?: number;
}

/**
 * Lets the reads and changes that a test left on their way get their answers, then empties the
 * clients of the test. Run after each test, before the mocks and the session are reset, it keeps a
 * request from reaching the mocks of the next test: a read still on its way when a test ended
 * used to meet the reset mocks, get a 401, and leave again with the session of the next test
 * (issue #198). Emptying the clients also drops the changes paused while offline, which the
 * network coming back would send otherwise.
 *
 * The wait stops at `timeoutMs`, for a request that a test leaves unanswered on purpose. Each
 * client is settled once: the next call only looks at the clients created since.
 *
 * @param params The longest wait.
 * @returns A promise that settles once no client has a request on its way, or at the limit.
 */
export async function settleTestQueryClients({
  timeoutMs = SETTLE_TIMEOUT_MS,
}: SettleTestQueryClientsParams = {}): Promise<void> {
  const queryClients = [...testQueryClients];
  testQueryClients.clear();
  const deadline = realNow() + timeoutMs;
  while (queryClients.some(hasRequestOnItsWay)) {
    // Written this way, a `NaN` deadline ends the wait at once: `>= NaN` would never be true.
    const isWithinLimit = realNow() < deadline;
    if (!isWithinLimit) {
      break;
    }
    await pause(SETTLE_POLL_MS);
  }
  queryClients.forEach((queryClient) => {
    queryClient.clear();
  });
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
