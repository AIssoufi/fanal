import { RouterProvider } from '@tanstack/react-router';
import { useState } from 'react';

import { AppErrorBoundary } from '../components/AppErrorBoundary/AppErrorBoundary';
import { ToastProvider } from '../components/ToastProvider/ToastProvider';
import { createAppRouter, type CreateAppRouterParams } from '../router/router';

/** Props of {@link App}. */
export type AppProps = CreateAppRouterParams;

/**
 * Root component of the Fanal web app: the router, which renders the page of the current
 * address in its layout, inside the error boundary that shows the server error page, and the
 * toasts, which stay through an error. A new try starts reloading the data of the router; the
 * load is not awaited, since it settles only once the router renders again.
 */
export function App({ history }: AppProps) {
  const [router] = useState(() => createAppRouter({ history }));

  return (
    <ToastProvider>
      <AppErrorBoundary onRetry={() => void router.invalidate()}>
        <RouterProvider router={router} />
      </AppErrorBoundary>
    </ToastProvider>
  );
}
