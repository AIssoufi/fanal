import { screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { mockAuthState } from '../../../../mocks/auth/state';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import type { GoogleSignInFailure } from '../../../../router/types';
import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { GoogleSignIn, type GoogleSignInProps } from './GoogleSignIn';

/** Problem of an API without the sign-in with Google. */
const UNAVAILABLE = {
  type: 'https://fanal.issoufi.fr/problems/google-sign-in-unavailable',
  title: 'Sign-in with Google unavailable',
  status: 503,
};

/**
 * Renders the button on the sign-in page.
 *
 * @param params The props, and the address of the page.
 * @returns The render result, with the router.
 */
function renderGoogle({
  path = '/connexion',
  ...props
}: GoogleSignInProps & { path?: string } = {}) {
  return renderWithRouter({ ui: <GoogleSignIn {...props} />, path });
}

/**
 * Returns « Continuer avec Google ».
 *
 * @returns The button.
 */
function googleButton() {
  return screen.getByRole('button', { name: 'Continuer avec Google' });
}

describe('GoogleSignIn', () => {
  it('shows the button with its mark and the separator of the Login mockup, without violation', async () => {
    const { container } = await renderGoogle();

    expect(googleButton()).toHaveTextContent('GContinuer avec Google');
    expect(screen.getByText('G')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('ou avec votre e-mail')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('signs in with the choice of the box, then opens the page asked for', async () => {
    const getRemember = vi.fn(() => true);
    const { router } = await renderGoogle({ getRemember, returnPath: '/brouillons' });
    expect(getRemember).not.toHaveBeenCalled();

    await userEvent.click(googleButton());

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/brouillons');
    });
    expect(getRemember).toHaveBeenCalledOnce();
    expect(mockAuthState.refreshTokens.get('mock-refresh-1')?.persistent).toBe(true);
  });

  it('turns grey and says « Connexion avec Google… » while the API answers', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.post(apiUrl('/auth/google'), async () => {
        await gate;
        return undefined;
      }),
    );
    const { router } = await renderGoogle();

    await userEvent.click(googleButton());

    const waiting = await screen.findByRole('button', { name: 'Connexion avec Google…' });
    expect(waiting).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('G')).toBeNull();
    release();
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/');
    });
  });

  it.each<[GoogleSignInFailure, string]>([
    ['refus', 'Connexion avec Google annulée.'],
    ['expire', 'La connexion avec Google a pris trop de temps. Réessayez.'],
    [
      'compte-inconnu',
      'Aucun compte Fanal n’utilise cette adresse Google. Créez d’abord un compte avec cette adresse.',
    ],
    ['sans-espace', 'Ce compte n’appartient à aucun espace de travail.'],
    [
      'indisponible',
      'La connexion avec Google n’est pas disponible pour le moment. Connectez-vous avec votre e-mail.',
    ],
    ['erreur', 'La connexion avec Google a échoué. Réessayez.'],
  ])('tells the failure %s that the address brought back', async (failure, message) => {
    const { router } = await renderGoogle({
      path: `/connexion?echec=${failure}`,
      failure,
    });

    expect(await screen.findByText(message)).toBeInTheDocument();
    await waitFor(() => {
      expect(router.state.location.search).toEqual({});
    });
    expect(screen.getByText(message)).toBeInTheDocument();
  });

  it('forgets the failure of the address at the next try', async () => {
    server.use(http.post(apiUrl('/auth/google'), () => new Promise<never>(() => undefined)));
    await renderGoogle({ path: '/connexion?echec=refus', failure: 'refus' });
    expect(screen.getByText('Connexion avec Google annulée.')).toBeInTheDocument();

    await userEvent.click(googleButton());

    expect(screen.queryByText('Connexion avec Google annulée.')).toBeNull();
  });

  it.each([
    [
      'an API without the sign-in with Google',
      () =>
        HttpResponse.json(UNAVAILABLE, {
          status: 503,
          headers: { 'Content-Type': 'application/problem+json' },
        }),
      'La connexion avec Google n’est pas disponible pour le moment. Connectez-vous avec votre e-mail.',
      'status',
    ],
    [
      'a lost network',
      () => HttpResponse.error(),
      'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
      'alert',
    ],
  ])('tells why the sign-in did not start, for %s', async (_case, answer, message, role) => {
    server.use(http.post(apiUrl('/auth/google'), answer));
    await renderGoogle({ path: '/connexion?echec=erreur', failure: 'erreur' });

    await userEvent.click(googleButton());

    expect(await screen.findByRole(role)).toHaveTextContent(message);
    expect(screen.queryByText('La connexion avec Google a échoué. Réessayez.')).toBeNull();
    expect(googleButton()).not.toHaveAttribute('aria-busy', 'true');
  });

  it('renders without props, toward the dashboard without staying signed in', async () => {
    const { router } = await renderGoogle();

    await userEvent.click(googleButton());

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/');
    });
    expect(mockAuthState.refreshTokens.get('mock-refresh-1')?.persistent).toBe(false);
  });
});
