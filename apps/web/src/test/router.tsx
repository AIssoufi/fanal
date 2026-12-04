import type { QueryClient } from '@tanstack/react-query';
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

import { App } from '../App/App';
import { createQueryWrapper, createTestQueryClient } from './query';

/** Parameters of {@link renderApp}. */
export interface RenderAppParams {
  /** Address the app opens on, such as "/calendrier?vue=semaine". */
  path?: string;
  /** Client of the data layer: a new test client, whose tries do not wait, by default. */
  queryClient?: QueryClient;
}

/**
 * Renders the whole app on an address kept in memory, and waits for the page heading.
 *
 * @param params The address to open and the client of the data layer.
 * @returns The render result, the history to read the address from and the query client.
 */
export async function renderApp({
  path = '/',
  queryClient = createTestQueryClient(),
}: RenderAppParams = {}) {
  const history = createMemoryHistory({ initialEntries: [path] });
  const view = render(<App history={history} queryClient={queryClient} />);
  await screen.findByRole('heading', { level: 1 });
  return { history, queryClient, ...view };
}

/** Parameters of {@link renderWithRouter}. */
export interface RenderWithRouterParams {
  /** Element to render, such as a navigation with router links. */
  ui: ReactNode;
  /** Current address, which sets the current link. */
  path?: string;
  /** Client of the data layer: a new test client by default. */
  queryClient?: QueryClient;
}

/**
 * Renders an element inside a router with a single route, so that its links work and know which
 * one is current, and inside a data layer of its own. Every other address keeps the element on
 * screen, so that a test reads where a navigation led from the router.
 *
 * @param params The element, the current address and the client of the data layer.
 * @returns The render result, with the router.
 */
export async function renderWithRouter({
  ui,
  path = '/',
  queryClient = createTestQueryClient(),
}: RenderWithRouterParams) {
  const rootRoute = createRootRoute({ component: () => ui, notFoundComponent: () => null });
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await router.load();
  const view = render(<RouterProvider router={router} />, {
    wrapper: createQueryWrapper(queryClient),
  });
  return { router, ...view };
}
