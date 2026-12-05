import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { sessionStore } from '../../api/session/store';
import { DEMO_ACCOUNT } from '../../mocks/auth/constants';
import { setNetwork } from '../../test/network';
import { renderApp, renderWithRouter } from '../../test/router';
import { buildSessionResponse, openTestSession, signInWithMocks } from '../../test/session';
import { AppLayout } from './AppLayout';
import * as styles from './AppLayout.css';

describe('AppLayout', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the three navigations and the main landmark without a session', async () => {
    await renderWithRouter({ ui: <AppLayout /> });

    const navigations = screen.getAllByRole('navigation', { name: 'Navigation principale' });
    expect(navigations).toHaveLength(3);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Mon profil/ })).toBeNull();
  });

  it('places each navigation in the slot that shows it on its screens', async () => {
    openTestSession();
    await renderWithRouter({ ui: <AppLayout /> });

    const [sidebar, rail, tabBar] = screen.getAllByRole('navigation');
    expect(sidebar?.parentElement).toHaveClass(styles.sidebarSlot);
    expect(rail?.parentElement).toHaveClass(styles.railSlot);
    expect(tabBar?.parentElement).toHaveClass(styles.tabBarSlot);
  });

  it.each(['/publier', '/publier/3f0a1b2c-0004-4d5e-9f60-718293a4b5c6'])(
    'leaves the tab bar out of the editor, %s',
    async (path) => {
      openTestSession();
      await renderApp({ path });

      const navigations = screen.getAllByRole('navigation', { name: 'Navigation principale' });
      expect(navigations.map((navigation) => navigation.parentElement?.className)).toEqual([
        styles.sidebarSlot,
        styles.railSlot,
      ]);
    },
  );

  it('keeps the tab bar of a viewer, who meets the access denied page on the editor', async () => {
    openTestSession();
    sessionStore.getState().openSession({
      response: buildSessionResponse({ workspace: { ...DEMO_ACCOUNT.workspace, role: 'viewer' } }),
    });
    await renderApp({ path: '/publier' });

    expect(screen.getAllByRole('navigation', { name: 'Navigation principale' })).toHaveLength(3);
  });

  it('keeps the tab bar on the other pages, such as the drafts', async () => {
    openTestSession();
    await renderApp({ path: '/brouillons' });

    expect(screen.getAllByRole('navigation', { name: 'Navigation principale' })).toHaveLength(3);
  });

  it('reports a lost network above the page', async () => {
    await renderWithRouter({ ui: <AppLayout /> });

    setNetwork(false);

    expect(within(screen.getByRole('main')).getByRole('status')).toHaveTextContent(
      'Connexion perdue.',
    );
  });

  it('shows the user and the workspace of the session, without counts', async () => {
    openTestSession();
    await renderWithRouter({ ui: <AppLayout /> });

    // The card of the sidebar shows the name first, the rail only the initials.
    expect(screen.getByRole('link', { name: 'Camille Roux, Mon profil' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mon profil, Camille Roux' })).toBeInTheDocument();
    const [sidebarElement] = screen.getAllByRole('navigation');
    if (!sidebarElement) {
      throw new Error('The sidebar is missing.');
    }
    const sidebar = within(sidebarElement);
    expect(sidebar.getByText('Maison Lumen')).toBeInTheDocument();
    expect(sidebar.getByRole('link', { name: 'Brouillons' })).toBeInTheDocument();
    expect(sidebar.getByRole('link', { name: 'Comptes' })).toBeInTheDocument();
  });

  it('signs out from the sidebar, to the sign-in page', async () => {
    const user = userEvent.setup();
    await signInWithMocks();
    const { router } = await renderWithRouter({ ui: <AppLayout />, path: '/calendrier' });

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/connexion');
    });
    expect(sessionStore.getState().session).toBeNull();
  });

  it('keeps showing the session under the dialog once it expires', async () => {
    openTestSession();
    await renderWithRouter({ ui: <AppLayout /> });

    act(() => {
      sessionStore.getState().expireSession();
    });

    expect(screen.getByRole('alertdialog', { name: 'Votre session a expiré' })).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Camille Roux, Mon profil', hidden: true }),
    ).toBeInTheDocument();
  });

  it('keeps the session expired dialog closed while the session is valid', async () => {
    openTestSession();
    await renderWithRouter({ ui: <AppLayout /> });

    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});
