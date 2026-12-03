import type { QueryClient } from '@tanstack/react-query';
import { createRouter, type RouterHistory } from '@tanstack/react-router';

import { routeTree } from './routeTree';

/** Parameters of {@link createAppRouter}. */
export interface CreateAppRouterParams {
  /** History the router reads and writes: the browser address by default, a memory in tests. */
  history?: RouterHistory;
  /** Client of the data layer, given to every route in its context. */
  queryClient: QueryClient;
}

/**
 * Creates the router of the app, with every route of the screen index.
 *
 * No route has an error component, and the router's own catch-all is off: an error that breaks a
 * page reaches `AppErrorBoundary`, around the router, which shows the server error page and keeps
 * the count of tries.
 *
 * @param params Options of the router.
 * @returns The router, to give to `RouterProvider`.
 */
export function createAppRouter({ history, queryClient }: CreateAppRouterParams) {
  return createRouter({
    routeTree,
    history,
    context: { queryClient },
    disableGlobalCatchBoundary: true,
  });
}

declare module '@tanstack/react-router' {
  /** Registers the routes of the app, so that links and hooks are typed against them. */
  interface Register {
    /** Router of the app. */
    router: ReturnType<typeof createAppRouter>;
  }
}
