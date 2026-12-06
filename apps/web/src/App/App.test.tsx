import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HEALTH_QUERY_KEY } from '../api/constants';
import { sessionStore } from '../api/session/store';
import { MOCK_SOCIAL_ACCOUNTS } from '../mocks/accounts/constants';
import { MOCK_POST_SEEDS } from '../mocks/posts/constants';
import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import { PAGES } from '../router/constants';
import { renderApp } from '../test/router';
import { openTestSession, signInOnMocks } from '../test/session';

/**
 * How the menu page behaves in a test: it breaks when it renders, to reach the server error page,
 * or reads the health of the API, to play the answers of the API.
 */
const menuPageMock = vi.hoisted(() => ({ breaks: false, readsHealth: false }));

vi.mock('../components/AppLayout/MenuPage/MenuPage', async (importOriginal) => {
  const original =
    await importOriginal<typeof import('../components/AppLayout/MenuPage/MenuPage')>();
  const { useQuery } = await import('@tanstack/react-query');
  const { healthQueryOptions } = await import('../api/health');

  /**
   * Menu page that reads the health of the API while it shows, as a screen reads its data.
   *
   * @returns The menu page.
   */
  function ReadingMenuPage() {
    useQuery(healthQueryOptions);
    return <original.MenuPage />;
  }

  return {
    MenuPage: () => {
      if (menuPageMock.breaks) {
        throw new Error('Page cassée');
      }
      return menuPageMock.readsHealth ? <ReadingMenuPage /> : <original.MenuPage />;
    },
  };
});

/** Name of the navigations of the app, which the pages without a session never show. */
const APP_NAVIGATION = 'Navigation principale';

/** Thursday 3 December 2026, the day of the Calendar mockup, the month that the calendar shows. */
const NOW = new Date('2026-12-03T08:00:00Z');

/** Dashboard, which greets the user of the tests. */
const DASHBOARD_PAGE = { ...PAGES.dashboard, title: 'Bonjour Camille' };

/** Month view of the calendar, titled with its month. */
const CALENDAR_MONTH_PAGE = { ...PAGES.calendar, title: 'Décembre 2026' };

/** Settings of an account: a dialog over the accounts page, which keeps its title. */
const ACCOUNT_SETTINGS_PAGE = { ...PAGES.accountSettings, title: PAGES.accounts.title };

/** Week view of the calendar, titled with its Monday. */
const CALENDAR_WEEK_PAGE = { ...PAGES.calendar, title: 'Semaine du 30 novembre' };

/** A saved draft in the editor, titled after it, its tab too. */
const SAVED_DRAFT_PAGE = {
  ...PAGES.compose,
  title: 'Modifier le brouillon',
  documentTitle: 'Fanal, modifier le brouillon',
};

/**
 * Pages of a signed-in user, by address. The profile, which reads the API before it shows, has
 * its own tests in `ProfilePage.test.tsx`.
 */
const APP_PAGES = [
  ['/', DASHBOARD_PAGE],
  ['/calendrier', CALENDAR_MONTH_PAGE],
  ['/calendrier?vue=semaine', CALENDAR_WEEK_PAGE],
  ['/brouillons', PAGES.drafts],
  ['/validation', PAGES.review],
  ['/comptes', PAGES.accounts],
  [`/comptes/${MOCK_SOCIAL_ACCOUNTS.facebook}`, ACCOUNT_SETTINGS_PAGE],
  ['/statistiques', PAGES.stats],
  ['/menu', PAGES.menu],
] as const;

/** Pages of the editor, which go without the tab bar of a phone, by address. */
const EDITOR_PAGES = [
  ['/publier', PAGES.compose],
  [`/publier/${MOCK_POST_SEEDS[0]?.id ?? ''}`, SAVED_DRAFT_PAGE],
] as const;

/** Pages without navigation, by address. */
const PUBLIC_PAGES = [
  ['/connexion', PAGES.login],
  ['/inscription', PAGES.signup],
  ['/mot-de-passe-oublie', PAGES.forgotPassword],
  ['/mentions-legales', PAGES.legalNotice],
  ['/confidentialite', PAGES.privacy],
] as const;

/** Entries of the sidebar and the pages they lead to. */
const SIDEBAR_PAGES = [
  ['Publications', PAGES.compose],
  ['Calendrier', CALENDAR_MONTH_PAGE],
  ['Brouillons', PAGES.drafts],
  ['À valider', PAGES.review],
  ['Comptes', PAGES.accounts],
  ['Statistiques', PAGES.stats],
  ['Tableau de bord', DASHBOARD_PAGE],
] as const;

describe('App', () => {
  // The pages of a signed-in user need a session; the tests without one close it first.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();
  });

  afterEach(() => {
    vi.useRealTimers();
    menuPageMock.breaks = false;
    menuPageMock.readsHealth = false;
    vi.restoreAllMocks();
  });

  it.each(APP_PAGES)('shows %s in the layout with the navigation', async (path, page) => {
    await renderApp({ path });

    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { level: 1, name: page.title })).toBeInTheDocument();
    expect(document.title).toBe(page.documentTitle);
    expect(screen.getAllByRole('navigation', { name: 'Navigation principale' })).toHaveLength(3);
  });

  it.each(EDITOR_PAGES)(
    'shows %s in the layout with the sidebar and the rail, without the tab bar',
    async (path, page) => {
      await renderApp({ path });

      const main = screen.getByRole('main');
      expect(within(main).getByRole('heading', { level: 1, name: page.title })).toBeInTheDocument();
      expect(document.title).toBe(page.documentTitle);
      expect(screen.getAllByRole('navigation', { name: 'Navigation principale' })).toHaveLength(2);
    },
  );

  it.each(PUBLIC_PAGES)('shows %s alone, without navigation', async (path, page) => {
    await renderApp({ path });

    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { level: 1, name: page.title })).toBeInTheDocument();
    expect(document.title).toBe(page.documentTitle);
    expect(screen.queryByRole('navigation', { name: APP_NAVIGATION })).toBeNull();
  });

  it.each(['/inconnue', '/brouillons/7f3a/autre', '/calendrier/semaine'])(
    'shows the not-found page for %s',
    async (path) => {
      await renderApp({ path });

      expect(
        screen.getByRole('heading', { level: 1, name: 'Cette page n’existe pas' }),
      ).toBeInTheDocument();
      expect(document.title).toBe('Fanal, page introuvable');
      expect(screen.queryByRole('navigation', { name: APP_NAVIGATION })).toBeNull();
    },
  );

  it('leads from the not-found page to the calendar', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/inconnue' });

    await user.click(screen.getByRole('link', { name: 'Ouvrir le calendrier' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: CALENDAR_MONTH_PAGE.title }),
    ).toBeInTheDocument();
    expect(history.location.pathname).toBe('/calendrier');
  });

  it('shows the server error page when a page breaks, then the page once a try works', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    menuPageMock.breaks = true;
    await renderApp({ path: '/menu' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Fanal ne répond pas pour le moment' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Fanal, service indisponible');
    expect(screen.queryByRole('navigation', { name: APP_NAVIGATION })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText(/^Toujours indisponible après 1 essai\./)).toBeInTheDocument();

    menuPageMock.breaks = false;
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: PAGES.menu.title }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('navigation', { name: 'Navigation principale' })).toHaveLength(3);
  });

  it('shows the server error page when the API fails a read, then the page once it answers', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    server.use(http.get(apiUrl('/health'), () => new HttpResponse(null, { status: 500 })));
    menuPageMock.readsHealth = true;
    const { queryClient } = await renderApp({ path: '/menu' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fanal ne répond pas pour le moment' }),
    ).toBeInTheDocument();

    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    await waitFor(() => {
      expect(queryClient.getQueryState(HEALTH_QUERY_KEY)?.status).toBe('success');
    });
    expect(screen.getByRole('heading', { level: 1, name: PAGES.menu.title })).toBeInTheDocument();
  });

  it('leaves a client error of the API to the page that reads', async () => {
    server.use(http.get(apiUrl('/health'), () => new HttpResponse(null, { status: 404 })));
    menuPageMock.readsHealth = true;
    const { queryClient } = await renderApp({ path: '/menu' });

    await waitFor(() => {
      expect(queryClient.getQueryState(HEALTH_QUERY_KEY)?.status).toBe('error');
    });
    expect(screen.getByRole('heading', { level: 1, name: PAGES.menu.title })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Fanal ne répond pas pour le moment' }),
    ).toBeNull();
  });

  it('keeps an empty notifications area beside the pages', async () => {
    await renderApp({ path: '/' });

    expect(screen.getByRole('region', { name: 'Notifications' })).toBeEmptyDOMElement();
  });

  it.each(['?vue=mois', '?vue=jour', '?vue=', '?vue=1'])(
    'opens the calendar whatever the view in %s',
    async (search) => {
      await renderApp({ path: `/calendrier${search}` });

      expect(
        screen.getByRole('heading', { level: 1, name: CALENDAR_MONTH_PAGE.title }),
      ).toBeInTheDocument();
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
      const link = within(sidebar).getByRole('link', { name: new RegExp(`^${label}( \\d+)?$`) });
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

describe('App without a session', () => {
  it.each(APP_PAGES)('opens the sign-in page instead of %s', async (path) => {
    const { history } = await renderApp({ path });

    expect(screen.getByRole('heading', { level: 1, name: PAGES.login.title })).toBeInTheDocument();
    expect(history.location.pathname).toBe('/connexion');
    expect(screen.queryByRole('navigation', { name: APP_NAVIGATION })).toBeNull();
  });

  it('keeps the page asked for, then opens it once signed in', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/calendrier?vue=semaine&jour=2026-12-03' });
    expect(history.location.search).toBe(
      '?retour=%2Fcalendrier%3Fvue%3Dsemaine%26jour%3D2026-12-03',
    );

    await user.type(screen.getByLabelText('Adresse e-mail'), 'camille@maisonlumen.fr');
    await user.type(screen.getByLabelText('Mot de passe'), 'Lanterne2026');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: CALENDAR_WEEK_PAGE.title }),
    ).toBeInTheDocument();
    expect(history.location.href).toBe('/calendrier?vue=semaine&jour=2026-12-03');
    expect(screen.getByRole('link', { name: 'Camille Roux, Mon profil' })).toBeInTheDocument();
  });

  it('opens the dashboard once signed in from a return that would leave the app', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/connexion?retour=%2F%2Fevil.example' });

    await user.type(screen.getByLabelText('Adresse e-mail'), 'camille@maisonlumen.fr');
    await user.type(screen.getByLabelText('Mot de passe'), 'Lanterne2026');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: DASHBOARD_PAGE.title }),
    ).toBeInTheDocument();
    expect(history.location.href).toBe('/');
  });

  it('restores the session of the cookie, as after a reload', async () => {
    await signInOnMocks();

    const { history } = await renderApp({ path: '/brouillons' });

    expect(screen.getByRole('heading', { level: 1, name: PAGES.drafts.title })).toBeInTheDocument();
    expect(history.location.pathname).toBe('/brouillons');
    expect(sessionStore.getState().session?.user.name).toBe('Camille Roux');
  });

  it('shows the server error page when the API cannot be reached', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    server.use(http.post(apiUrl('/auth/refresh'), () => HttpResponse.error()));

    await renderApp({ path: '/brouillons' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Fanal ne répond pas pour le moment' }),
    ).toBeInTheDocument();
  });
});
