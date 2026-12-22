import { render, screen, waitFor, within } from '@testing-library/react';
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { ToastContext } from '../../../../components/ToastProvider/context';
import { ToastProvider } from '../../../../components/ToastProvider/ToastProvider';
import type { Network } from '../../../../api/types';
import type { ConnectionFailure } from '../../../../router/types';
import { renderWithRouter } from '../../../../test/router';
import { useFailedConnectionToast } from './useFailedConnectionToast';

/** Props of {@link FailureProbe}. */
interface FailureProbeProps {
  /** Reason of the failure in the address. */
  failure?: ConnectionFailure;
  /** Network of the failure in the address. */
  network?: Network;
}

/**
 * Calls the hook with a reason.
 *
 * @returns Nothing to see.
 */
function FailureProbe({ failure, network }: FailureProbeProps) {
  useFailedConnectionToast({ failure, network });
  return null;
}

/**
 * Renders the hook on the accounts page, inside the toasts of the app.
 *
 * @param params The reason, and the address it came in.
 * @returns The render result, with the router.
 */
async function renderProbe({ failure, network, path }: FailureProbeProps & { path: string }) {
  return renderWithRouter({
    ui: (
      <ToastProvider>
        <FailureProbe failure={failure} network={network} />
      </ToastProvider>
    ),
    path,
  });
}

/**
 * Returns the region of the toasts.
 *
 * @returns The region « Notifications ».
 */
function toasts() {
  return screen.getByRole('region', { name: 'Notifications' });
}

describe('useFailedConnectionToast', () => {
  it.each<[ConnectionFailure, string]>([
    ['refus', 'Connexion annulée\u00a0: le réseau n’a pas autorisé Fanal.'],
    [
      'expire',
      'La connexion a pris trop de temps. Recommencez depuis «\u00a0Connecter un compte\u00a0».',
    ],
    ['erreur', 'Le compte n’a pas pu être connecté. Réessayez.'],
  ])('tells the reason %s once, and drops it from the address', async (failure, message) => {
    const { router } = await renderProbe({ failure, path: `/comptes?echec=${failure}` });

    await waitFor(() => {
      expect(router.state.location.search).toEqual({});
    });
    expect(router.state.location.pathname).toBe('/comptes');
    expect(within(toasts()).getAllByRole('status')).toHaveLength(1);
    expect(within(toasts()).getByRole('status').textContent).toContain(message);
  });

  it('names the network that refused, and drops it from the address', async () => {
    const { router } = await renderProbe({
      failure: 'refus',
      network: 'linkedin',
      path: '/comptes?echec=refus&reseau=linkedin',
    });

    await waitFor(() => {
      expect(router.state.location.search).toEqual({});
    });
    expect(within(toasts()).getByRole('status')).toHaveTextContent(
      'Connexion annulée : LinkedIn n’a pas autorisé Fanal.',
    );
  });

  it('tells nothing without a reason, and keeps the address', async () => {
    const { router } = await renderProbe({ path: '/comptes?connecte=abc' });

    expect(toasts()).toBeEmptyDOMElement();
    expect(router.state.location.search).toEqual({ connecte: 'abc' });
  });

  it('asks for one toast, though strict mode runs the effect twice', async () => {
    const showToast = vi.fn(() => 'toast');
    const rootRoute = createRootRoute({
      component: () => (
        <ToastContext value={{ showToast, dismissToast: vi.fn() }}>
          <FailureProbe failure="expire" />
        </ToastContext>
      ),
    });
    const router = createRouter({
      routeTree: rootRoute,
      history: createMemoryHistory({ initialEntries: ['/comptes?echec=expire'] }),
    });
    await router.load();

    // The whole tree mounts in strict mode, so that the effect runs twice.
    render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    );

    await waitFor(() => {
      expect(router.state.location.search).toEqual({});
    });
    expect(showToast).toHaveBeenCalledExactlyOnceWith({
      message:
        'La connexion a pris trop de temps. Recommencez depuis «\u00a0Connecter un compte\u00a0».',
    });
  });
});
