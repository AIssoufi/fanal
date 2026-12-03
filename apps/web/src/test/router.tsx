import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

import { App } from '../App/App';

/** Parameters of {@link renderApp}. */
export interface RenderAppParams {
  /** Address the app opens on, such as "/calendrier?vue=semaine". */
  path?: string;
}

/**
 * Renders the whole app on an address kept in memory, and waits for the page heading.
 *
 * @param params The address to open.
 * @returns The render result, and the history to read the address from.
 */
export async function renderApp({ path = '/' }: RenderAppParams = {}) {
  const history = createMemoryHistory({ initialEntries: [path] });
  const view = render(<App history={history} />);
  await screen.findByRole('heading', { level: 1 });
  return { history, ...view };
}

/** Parameters of {@link renderWithRouter}. */
export interface RenderWithRouterParams {
  /** Element to render, such as a navigation with router links. */
  ui: ReactNode;
  /** Current address, which sets the current link. */
  path?: string;
}

/**
 * Renders an element inside a router with a single route, so that its links work and know which
 * one is current.
 *
 * @param params The element and the current address.
 * @returns The render result.
 */
export async function renderWithRouter({ ui, path = '/' }: RenderWithRouterParams) {
  const rootRoute = createRootRoute({ component: () => ui, notFoundComponent: () => null });
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await router.load();
  return render(<RouterProvider router={router} />);
}
