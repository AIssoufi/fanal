import { createRouter, type RouterHistory } from '@tanstack/react-router';

import { routeTree } from './routeTree';

/** Parameters of {@link createAppRouter}. */
export interface CreateAppRouterParams {
  /** History the router reads and writes: the browser address by default, a memory in tests. */
  history?: RouterHistory;
}

/**
 * Creates the router of the app, with every route of the screen index.
 *
 * @param params Options of the router.
 * @returns The router, to give to `RouterProvider`.
 */
export function createAppRouter({ history }: CreateAppRouterParams = {}) {
  return createRouter({ routeTree, history });
}

declare module '@tanstack/react-router' {
  /** Registers the routes of the app, so that links and hooks are typed against them. */
  interface Register {
    /** Router of the app. */
    router: ReturnType<typeof createAppRouter>;
  }
}
