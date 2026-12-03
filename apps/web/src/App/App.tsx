import { RouterProvider } from '@tanstack/react-router';
import { useState } from 'react';

import { createAppRouter, type CreateAppRouterParams } from '../router/router';

/** Props of {@link App}. */
export type AppProps = CreateAppRouterParams;

/**
 * Root component of the Fanal web app: the router, which renders the page of the current
 * address in its layout.
 */
export function App({ history }: AppProps) {
  const [router] = useState(() => createAppRouter({ history }));
  return <RouterProvider router={router} />;
}
