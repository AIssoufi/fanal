import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { GoogleSignInFailure } from '../../../../router/types';
import { renderWithRouter } from '../../../../test/router';
import {
  type UseGoogleSignInFailureParams,
  useGoogleSignInFailure,
} from './useGoogleSignInFailure';

/** Writes the reason that the hook keeps. */
function Failure(params: UseGoogleSignInFailureParams) {
  return <output>{useGoogleSignInFailure(params) ?? 'none'}</output>;
}

/**
 * Renders the hook on an address of the sign-in page.
 *
 * @param params The address, and what the hook reads from it.
 * @returns The router.
 */
async function renderFailure({ path, ...params }: UseGoogleSignInFailureParams & { path: string }) {
  const { router } = await renderWithRouter({ ui: <Failure {...params} />, path });
  return router;
}

describe('useGoogleSignInFailure', () => {
  it.each<GoogleSignInFailure>(['refus', 'compte-inconnu', 'indisponible'])(
    'keeps %s and drops it from the address, with the page to come back to',
    async (failure) => {
      const router = await renderFailure({
        path: `/connexion?echec=${failure}&retour=%2Fbrouillons`,
        failure,
        returnPath: '/brouillons',
      });

      await waitFor(() => {
        expect(router.state.location.search).toEqual({ retour: '/brouillons' });
      });
      expect(router.state.location.pathname).toBe('/connexion');
      expect(screen.getByRole('status')).toHaveTextContent(failure);
    },
  );

  it('drops the reason alone without a page to come back to', async () => {
    const router = await renderFailure({ path: '/connexion?echec=erreur', failure: 'erreur' });

    await waitFor(() => {
      expect(router.state.location.search).toEqual({});
    });
    expect(screen.getByRole('status')).toHaveTextContent('erreur');
  });

  it('leaves an address without reason as it is', async () => {
    const router = await renderFailure({ path: '/connexion?retour=%2Fbrouillons' });

    expect(screen.getByRole('status')).toHaveTextContent('none');
    expect(router.state.location.search).toEqual({ retour: '/brouillons' });
    expect(router.history.length).toBe(1);
  });

  it('renders without params', async () => {
    const { router } = await renderWithRouter({ ui: <Failure />, path: '/connexion' });

    expect(screen.getByRole('status')).toHaveTextContent('none');
    expect(router.state.location.pathname).toBe('/connexion');
  });
});
