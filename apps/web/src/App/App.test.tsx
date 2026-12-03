import { screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { PlaceholderPageProps } from '../components/PlaceholderPage/PlaceholderPage';
import { PAGES } from '../router/constants';
import { renderApp } from '../test/router';

/** Titles of the pages that break when they render, to reach the server error page. */
const brokenPages = vi.hoisted(() => new Set<string>());

vi.mock('../components/PlaceholderPage/PlaceholderPage', async (importOriginal) => {
  const original =
    await importOriginal<typeof import('../components/PlaceholderPage/PlaceholderPage')>();
  return {
    PlaceholderPage: (props: PlaceholderPageProps) => {
      if (brokenPages.has(props.title ?? '')) {
        throw new Error('Page cassée');
      }
      return original.PlaceholderPage(props);
    },
  };
});

/** Pages of a signed-in user, by address. */
const APP_PAGES = [
  ['/', PAGES.dashboard],
  ['/publier', PAGES.compose],
  ['/publier/7f3a', PAGES.compose],
  ['/calendrier', PAGES.calendar],
  ['/calendrier?vue=semaine', PAGES.calendar],
  ['/brouillons', PAGES.drafts],
  ['/validation', PAGES.review],
  ['/comptes', PAGES.accounts],
  ['/comptes/maison-lumen-facebook', PAGES.accountSettings],
  ['/statistiques', PAGES.stats],
  ['/profil', PAGES.profile],
  ['/menu', PAGES.menu],
] as const;

/** Pages without navigation, by address. */
const PUBLIC_PAGES = [
  ['/connexion', PAGES.login],
  ['/inscription', PAGES.signup],
  ['/mot-de-passe-oublie', PAGES.forgotPassword],
] as const;

/** Entries of the sidebar and the pages they lead to. */
const SIDEBAR_PAGES = [
  ['Publications', PAGES.compose],
  ['Calendrier', PAGES.calendar],
  ['Brouillons', PAGES.drafts],
  ['Comptes', PAGES.accounts],
  ['Statistiques', PAGES.stats],
  ['Tableau de bord', PAGES.dashboard],
] as const;

describe('App', () => {
  afterEach(() => {
    brokenPages.clear();
    vi.restoreAllMocks();
  });

  it.each(APP_PAGES)('shows %s in the layout with the navigation', async (path, page) => {
    await renderApp({ path });

    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { level: 1, name: page.title })).toBeInTheDocument();
    expect(document.title).toBe(page.documentTitle);
    expect(screen.getAllByRole('navigation', { name: 'Navigation principale' })).toHaveLength(3);
  });

  it.each(PUBLIC_PAGES)('shows %s alone, without navigation', async (path, page) => {
    await renderApp({ path });

    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { level: 1, name: page.title })).toBeInTheDocument();
    expect(document.title).toBe(page.documentTitle);
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it.each(['/inconnue', '/brouillons/7f3a/autre', '/calendrier/semaine'])(
    'shows the not-found page for %s',
    async (path) => {
      await renderApp({ path });

      expect(
        screen.getByRole('heading', { level: 1, name: 'Cette page n’existe pas' }),
      ).toBeInTheDocument();
      expect(document.title).toBe('Fanal, page introuvable');
      expect(screen.queryByRole('navigation')).toBeNull();
    },
  );

  it('leads from the not-found page to the calendar', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/inconnue' });

    await user.click(screen.getByRole('link', { name: 'Ouvrir le calendrier' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: PAGES.calendar.title }),
    ).toBeInTheDocument();
    expect(history.location.pathname).toBe('/calendrier');
  });

  it('shows the server error page when a page breaks, then the page once a try works', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    brokenPages.add(PAGES.drafts.title);
    await renderApp({ path: '/brouillons' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Fanal ne répond pas pour le moment' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Fanal, service indisponible');
    expect(screen.queryByRole('navigation')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText(/^Toujours indisponible après 1 essai\./)).toBeInTheDocument();

    brokenPages.clear();
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: PAGES.drafts.title }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('navigation', { name: 'Navigation principale' })).toHaveLength(3);
  });

  it('keeps an empty notifications area beside the pages', async () => {
    await renderApp({ path: '/' });

    expect(screen.getByRole('region', { name: 'Notifications' })).toBeEmptyDOMElement();
  });

  it.each(['?vue=mois', '?vue=jour', '?vue=', '?vue=1'])(
    'opens the calendar whatever the view in %s',
    async (search) => {
      await renderApp({ path: `/calendrier${search}` });

      expect(screen.getByRole('heading', { level: 1, name: 'Calendrier' })).toBeInTheDocument();
    },
  );

  it('goes through every entry of the sidebar, marking the current one', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/' });
    const [sidebar] = screen.getAllByRole('navigation', { name: 'Navigation principale' });
    if (!sidebar) {
      throw new Error('The sidebar is missing.');
    }

    for (const [label, page] of SIDEBAR_PAGES) {
      const link = within(sidebar).getByRole('link', { name: new RegExp(`^${label}`) });
      await user.click(link);

      expect(
        await screen.findByRole('heading', { level: 1, name: page.title }),
      ).toBeInTheDocument();
      expect(link).toHaveAttribute('aria-current', 'page');
      expect(within(sidebar).getAllByRole('link', { current: 'page' })).toContain(link);
    }
    expect(history.location.pathname).toBe('/');
  });
});
