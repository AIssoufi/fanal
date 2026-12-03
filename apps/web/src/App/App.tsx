import {
  QueryClientProvider,
  QueryErrorResetBoundary,
  type QueryClient,
} from '@tanstack/react-query';
import { RouterProvider, type RouterHistory } from '@tanstack/react-router';
import { useState } from 'react';

import { createAppQueryClient } from '../api/queryClient';
import { AppErrorBoundary } from '../components/AppErrorBoundary/AppErrorBoundary';
import { ToastProvider } from '../components/ToastProvider/ToastProvider';
import { createAppRouter } from '../router/router';

/** Props of {@link App}. */
export interface AppProps {
  /** History the router reads and writes: the browser address by default, a memory in tests. */
  history?: RouterHistory;
  /** Client of the data layer: a new one by default; tests give one whose tries do not wait. */
  queryClient?: QueryClient;
}

/**
 * Root component of the Fanal web app: the router, which renders the page of the current
 * address in its layout, inside the error boundary that shows the server error page, and the
 * toasts, which stay through an error. Everything sits in the data layer (TanStack Query).
 *
 * A new try from the server error page lets the reads that failed run again, then starts
 * reloading the data of the router; the load is not awaited, since it settles only once the
 * router renders again.
 */
export function App({ history, queryClient }: AppProps) {
  const [client] = useState(() => queryClient ?? createAppQueryClient());
  const [router] = useState(() => createAppRouter({ history, queryClient: client }));

  return (
    <QueryClientProvider client={client}>
      <ToastProvider>
        <QueryErrorResetBoundary>
          {({ reset }) => (
            <AppErrorBoundary
              onRetry={() => {
                reset();
                void router.invalidate();
              }}
            >
              <RouterProvider router={router} />
            </AppErrorBoundary>
          )}
        </QueryErrorResetBoundary>
      </ToastProvider>
    </QueryClientProvider>
  );
}
