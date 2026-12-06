import { buttonRecipe } from '@fanal/ui';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { sessionStore } from '../../../api/session/store';
import { DEMO_ACCOUNT } from '../../../mocks/auth/constants';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { renderWithRouter } from '../../../test/router';
import { buildSessionResponse, openDemoTestSession, signInWithMocks } from '../../../test/session';
import { ToastProvider } from '../../ToastProvider/ToastProvider';
import { APP_VERSION } from './constants';
import { MenuPage } from './MenuPage';

/** Thursday 3 December 2026: the TikTok account of the mocks expires in 5 days. */
const NOW = new Date('2026-12-03T08:00:00Z');

/**
 * Renders the menu on `/menu`, inside the toasts of the app.
 *
 * @returns The render result with the router.
 */
function renderMenu() {
  return renderWithRouter({
    ui: (
      <ToastProvider>
        <MenuPage />
      </ToastProvider>
    ),
    path: '/menu',
  });
}

/**
 * Finds the list of the other sections.
 *
 * @returns The navigation landmark of the sections.
 */
function getSections() {
  return screen.getByRole('navigation', { name: 'Autres sections' });
}

describe('MenuPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the card of the user, the sections with their counts, and the version', async () => {
    await signInWithMocks();
    const { container } = await renderMenu();

    expect(screen.getByRole('heading', { level: 1, name: 'Menu' })).toBeInTheDocument();
    expect(document.title).toBe('Fanal, menu');
    expect(
      screen.getByRole('link', { name: 'Camille Roux Maison Lumen · Administrateur' }),
    ).toHaveAttribute('href', '/profil');
    const sections = getSections();
    expect(await within(sections).findByRole('link', { name: 'Brouillons 4' })).toHaveAttribute(
      'href',
      '/brouillons',
    );
    expect(
      await within(sections).findByRole('link', { name: 'Comptes et équipe 1 alerte' }),
    ).toHaveAttribute('href', '/comptes');
    expect(
      await within(sections).findByRole('link', { name: 'Publications à valider 2' }),
    ).toHaveAttribute('href', '/validation');
    expect(
      within(sections).getByRole('link', { name: 'Réglages et notifications' }),
    ).toHaveAttribute('href', '/profil');
    expect(within(sections).getAllByRole('link')).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeEnabled();
    const legalLinks = screen.getByRole('navigation', { name: 'Informations légales' });
    expect(within(legalLinks).getByRole('link', { name: 'Mentions légales' })).toHaveAttribute(
      'href',
      '/mentions-legales',
    );
    expect(within(legalLinks).getByRole('link', { name: 'Confidentialité' })).toHaveAttribute(
      'href',
      '/confidentialite',
    );
    const version = screen.getByText(`Fanal ${APP_VERSION} · Démo technique`);
    expect(legalLinks.compareDocumentPosition(version)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('names the role of an editor, and leaves the posts to review out', async () => {
    await signInWithMocks();
    const { session } = sessionStore.getState();
    sessionStore.getState().openSession({
      response: buildSessionResponse({
        access_token: session?.accessToken,
        workspace: { ...DEMO_ACCOUNT.workspace, role: 'editor' },
      }),
    });
    await renderMenu();

    expect(
      screen.getByRole('link', { name: 'Camille Roux Maison Lumen · Rédacteur' }),
    ).toBeInTheDocument();
    expect(await within(getSections()).findByRole('link', { name: 'Brouillons 4' })).toBeVisible();
    expect(within(getSections()).getAllByRole('link')).toHaveLength(3);
    expect(
      within(getSections()).queryByRole('link', { name: /Publications à valider/ }),
    ).toBeNull();
  });

  it('leaves the badge out while no account asks to be reconnected', async () => {
    vi.setSystemTime(new Date('2026-11-20T08:00:00Z'));
    await signInWithMocks();
    await renderMenu();

    expect(await within(getSections()).findByRole('link', { name: 'Brouillons 4' })).toBeVisible();
    await waitFor(() => {
      expect(within(getSections()).getByRole('link', { name: 'Comptes et équipe' })).toBeVisible();
    });
  });

  it('keeps the sections when the accounts cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    server.use(http.get(apiUrl('/accounts'), () => new HttpResponse(null, { status: 404 })));
    await signInWithMocks();
    await renderMenu();

    expect(await within(getSections()).findByRole('link', { name: 'Brouillons 4' })).toBeVisible();
    expect(within(getSections()).getByRole('link', { name: 'Comptes et équipe' })).toBeVisible();
  });

  it('signs out, then opens the sign-in page', async () => {
    const user = userEvent.setup();
    await signInWithMocks();
    const { router } = await renderMenu();

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/connexion');
    });
    expect(sessionStore.getState().session).toBeNull();
  });

  it('shows Visiteur Démo the box of the demo, « Créer mon compte » and « Quitter la démo »', async () => {
    await openDemoTestSession();
    const { container } = await renderMenu();

    expect(
      screen.getByRole('link', { name: 'Visiteur Démo Maison Lumen · Rédacteur' }),
    ).toHaveAttribute('href', '/profil');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Démo partagéeLes autres visiteurs voient vos changements, et tout revient à zéro chaque ' +
        'nuit. Rien ne part vraiment sur les réseaux.',
    );
    expect(await within(getSections()).findByRole('link', { name: 'Brouillons 4' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Créer mon compte' })).toHaveAttribute(
      'href',
      '/inscription',
    );
    expect(screen.getByRole('button', { name: 'Quitter la démo' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Se déconnecter' })).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('draws « Se déconnecter » and « Quitter la démo » as Danger outline buttons', async () => {
    const { dangerOutline } = buttonRecipe.classNames.variants.variant;
    await signInWithMocks();
    const { unmount } = await renderMenu();

    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toHaveClass(dangerOutline);
    unmount();
    await openDemoTestSession();
    await renderMenu();

    expect(screen.getByRole('button', { name: 'Quitter la démo' })).toHaveClass(dangerOutline);
  });

  it('leaves the demo for the sign-in page with « Quitter la démo »', async () => {
    const user = userEvent.setup();
    await openDemoTestSession();
    const { router } = await renderMenu();

    await user.click(screen.getByRole('button', { name: 'Quitter la démo' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/connexion');
    });
    expect(sessionStore.getState().session).toBeNull();
  });

  it('shows no box of the demo to another account', async () => {
    await signInWithMocks();
    await renderMenu();

    expect(screen.queryByText('Démo partagée')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Créer mon compte' })).toBeNull();
  });

  it('shows the sections without counts, and no card, without a session', async () => {
    await renderMenu();

    expect(screen.queryByRole('link', { name: /Camille Roux/ })).toBeNull();
    expect(
      within(getSections())
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Brouillons', 'Comptes et équipe', 'Réglages et notifications']);
    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeInTheDocument();
  });
});
