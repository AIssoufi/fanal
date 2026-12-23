import { act, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MOCK_SOCIAL_ACCOUNTS } from '../../../mocks/accounts/constants';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import {
  belowDesktopOnly,
  desktopOnly,
  hiddenOnPhone,
  phoneOnly,
} from '../../../styles/visibility.css';
import { findAxeViolations } from '../../../test/axe';
import { readWideText } from '../../../test/responsive';
import { renderWithRouter } from '../../../test/router';
import { getSectionByHeading } from '../../../test/sections';
import {
  openDemoAdminTestSession,
  openTestSession,
  openViewerTestSession,
} from '../../../test/session';
import { DashboardPage } from './DashboardPage';
import * as layout from './layout.css';

/** Accounts screen, with the Reconnect dialog of the TikTok account of the mocks open. */
const TIKTOK_RECONNECT_PATH = `/comptes?reconnecter=${MOCK_SOCIAL_ACCOUNTS.tiktok}`;

/** Thursday 3 December 2026, 09:00 in Paris, the day of the Dashboard mockup. */
const NOW = new Date('2026-12-03T08:00:00Z');

/** Tip of the Dashboard mockup, which the mocks give on its day. */
const MOCKUP_TIP =
  'Aucune publication n’est prévue le week-end du 12 décembre. Une vidéo courte sur TikTok le samedi garderait le fil actif.';

/**
 * Reads the key figures as « label: figure (line) ».
 *
 * @returns One text per figure, in order.
 */
function readFigures(): string[] {
  const figures = document.querySelectorAll('dl > div');
  return Array.from(figures, (figure) => {
    const [value = '', hint] = Array.from(figure.querySelectorAll('dd'), readWideText);
    const label = readWideText(figure.querySelector('dt'));
    return hint === undefined || hint === ''
      ? `${label}: ${value}`
      : `${label}: ${value} (${hint})`;
  });
}

/** End of the period of « Cette semaine » on the day of the mockup, seven days from today. */
const WEEK_END = '2026-12-09T23:00:00.000Z';

/** Time left to the reads that are not held, before a test says that the page still loads. */
const SETTLE_DELAY_MS = 200;

/**
 * Lets the reads that are not held reach the mocks and the page.
 *
 * @returns Once the delay is over.
 */
async function settle(): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, SETTLE_DELAY_MS);
  });
}

/**
 * Tells whether a read of `GET /calendar` asks for the posts of the week.
 *
 * @param request The read.
 * @returns Whether its period ends with the week.
 */
function isWeekRead(request: Request): boolean {
  return new URL(request.url).searchParams.get('to') === WEEK_END;
}

/**
 * Holds the reads of `GET /calendar` until the test lets them go; the mocks then answer them.
 *
 * @param isHeld Which reads to hold: every one by default.
 * @returns Lets the held reads go.
 */
function holdCalendarReads(isHeld: (request: Request) => boolean = () => true): () => void {
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.get(apiUrl('/calendar'), async ({ request }) => {
      if (isHeld(request)) {
        await held;
      }
      return undefined;
    }),
  );
  return () => {
    release();
  };
}

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('greets the user on the day it is, with the links and the figures of the workspace', async () => {
    openTestSession();
    const { container } = await renderWithRouter({
      ui: (
        <main>
          <DashboardPage />
        </main>
      ),
    });

    expect(screen.getByText('Jeudi 3 décembre 2026')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Bonjour Camille' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Voir le calendrier' })).toHaveAttribute(
      'href',
      '/calendrier',
    );
    expect(screen.getByRole('link', { name: 'Nouvelle publication' })).toHaveAttribute(
      'href',
      '/publier',
    );
    expect(document.title).toBe('Fanal, tableau de bord');
    await waitFor(() => {
      expect(readFigures()).toEqual([
        'Programmées en décembre: 6 (dont 2 aujourd’hui)',
        'Brouillons: 4 (3 avec une date prévue)',
        'Publiées en novembre: 0',
        'Comptes connectés: 5 (1 à reconnecter bientôt)',
      ]);
    });
    expect(within(container).getAllByRole('term')).toHaveLength(4);
    await screen.findByRole('heading', { level: 2, name: 'Aujourd’hui' });
    const todayCard = getSectionByHeading({ name: 'Aujourd’hui' });
    expect(within(todayCard).getByText('2 publications programmées')).toBeInTheDocument();
    expect(within(todayCard).getAllByRole('listitem').map(readWideText)).toEqual([
      '12:00Portrait de verrierLinkedIn · ProgramméeModifier',
      '18:00Soufflage en directTikTok · ProgramméeModifier',
    ]);
    const weekCard = getSectionByHeading({ name: 'Cette semaine' });
    expect(within(weekCard).getAllByRole('listitem')).toHaveLength(5);
    await screen.findByRole('heading', { level: 2, name: 'À valider' });
    const pendingCard = getSectionByHeading({ name: 'À valider' });
    expect(within(pendingCard).getByText('2 publications')).toBeInTheDocument();
    expect(within(pendingCard).getAllByRole('heading', { level: 3 })).toHaveLength(2);
    const accountsCard = getSectionByHeading({ name: 'Comptes' });
    expect(accountsCard).toHaveTextContent(
      'La connexion au compte TikTok lumen.atelier expire dans 5 jours. Reconnecter',
    );
    expect(within(accountsCard).getByRole('link', { name: 'Reconnecter' })).toHaveAttribute(
      'href',
      TIKTOK_RECONNECT_PATH,
    );
    expect(within(accountsCard).getByText('4 autres comptes connectés.')).toBeVisible();
    expect(await screen.findByText(MOCKUP_TIP)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Conseil' })).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('gives a tablet and a phone their header, the banner and the cards of their mockups', async () => {
    openTestSession();
    await renderWithRouter({ ui: <DashboardPage /> });

    const calendarLink = await screen.findByRole('link', { name: 'Voir le calendrier' });
    expect(calendarLink).toHaveClass(hiddenOnPhone);
    expect(within(calendarLink).getByText('Calendrier')).toHaveClass(belowDesktopOnly);
    expect(screen.getByRole('link', { name: 'Nouvelle publication' })).toHaveClass(desktopOnly);
    const menuLink = screen.getByRole('link', { name: 'Menu et profil' });
    expect(menuLink).toHaveClass(phoneOnly);
    expect(menuLink).toHaveAttribute('href', '/menu');
    expect(menuLink).toHaveTextContent('CR');
    expect(screen.getByText('Jeudi 3 décembre')).toHaveClass(phoneOnly);

    const banner = await screen.findByRole('link', {
      name: 'La connexion au compte TikTok lumen.atelier expire dans 5 jours. Reconnecter',
    });
    expect(banner).toHaveAttribute('href', TIKTOK_RECONNECT_PATH);
    expect(banner.parentElement).toHaveClass(belowDesktopOnly);

    await screen.findByRole('heading', { level: 2, name: 'À valider' });
    expect(getSectionByHeading({ name: 'Aujourd’hui' })).toHaveClass(layout.today);
    const pendingCard = getSectionByHeading({ name: 'À valider' });
    expect(pendingCard).toHaveClass(layout.pending);
    expect(within(pendingCard).getByText('· 2')).toHaveClass(belowDesktopOnly);
    expect(getSectionByHeading({ name: 'Cette semaine' })).toHaveClass(hiddenOnPhone);
    expect(getSectionByHeading({ name: 'Comptes' })).toHaveClass(desktopOnly);
    expect(await screen.findByText(MOCKUP_TIP)).toBeInTheDocument();
    expect(getSectionByHeading({ name: 'Conseil' })).toHaveClass(desktopOnly);
  });

  it('sends the focus to the title once an admin approves a post from « À valider »', async () => {
    openTestSession();
    const user = userEvent.setup();
    await renderWithRouter({ ui: <DashboardPage /> });

    await screen.findByRole('heading', { level: 2, name: 'À valider' });
    const pendingCard = getSectionByHeading({ name: 'À valider' });
    const [approve] = within(pendingCard).getAllByRole('button', { name: 'Valider' });
    if (!approve) {
      throw new Error('« À valider » lacks « Valider ».');
    }
    await user.click(approve);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Bonjour Camille' })).toHaveFocus();
    });
    await waitFor(() => {
      expect(within(pendingCard).getByText('1 publication')).toBeInTheDocument();
    });
  });

  it('gives a viewer no link to a new post', async () => {
    await openViewerTestSession();
    await renderWithRouter({ ui: <DashboardPage /> });

    expect(screen.getByRole('heading', { level: 1, name: 'Bonjour Inès' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Voir le calendrier' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nouvelle publication' })).toBeNull();
    await waitFor(() => {
      expect(screen.getAllByRole('term')).toHaveLength(4);
    });
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Aujourd’hui' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Modifier' })).toBeNull();
    expect(await screen.findByRole('heading', { level: 2, name: 'Comptes' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Reconnecter' })).toBeNull();
    expect(screen.queryByRole('heading', { level: 2, name: 'À valider' })).toBeNull();
  });

  it('offers no reconnection to an admin of the demo', async () => {
    await openDemoAdminTestSession();
    await renderWithRouter({ ui: <DashboardPage /> });

    expect(await screen.findByRole('heading', { level: 2, name: 'Comptes' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Reconnecter' })).toBeNull();
  });

  it('shows skeletons and « Chargement des données… » until the posts arrive', async () => {
    openTestSession();
    const release = holdCalendarReads();
    const { container } = await renderWithRouter({
      ui: (
        <main>
          <DashboardPage />
        </main>
      ),
    });

    expect(await screen.findByRole('status')).toHaveTextContent('Chargement des données…');
    expect(screen.getByRole('heading', { level: 1, name: 'Bonjour Camille' })).toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(container.querySelectorAll('[aria-hidden="true"] section')).toHaveLength(2);
    expect(screen.queryByRole('link', { name: 'Voir le calendrier' })).toBeNull();
    expect(screen.queryByRole('term')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);

    release();

    expect(await screen.findByRole('link', { name: 'Voir le calendrier' })).toBeInTheDocument();
    expect(screen.queryByText('Chargement des données…')).toBeNull();
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
    expect(await screen.findByRole('heading', { level: 2, name: 'Aujourd’hui' })).toBeVisible();
  });

  it.each([
    ['the posts of the week', isWeekRead],
    ['the figures', (request: Request) => !isWeekRead(request)],
  ])('keeps loading while %s have not arrived', async (_part, isHeld) => {
    openTestSession();
    const release = holdCalendarReads(isHeld);
    await renderWithRouter({ ui: <DashboardPage /> });

    await settle();

    expect(screen.getByRole('status')).toHaveTextContent('Chargement des données…');
    expect(screen.queryByRole('term')).toBeNull();
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
    release();
    expect(await screen.findByRole('link', { name: 'Voir le calendrier' })).toBeInTheDocument();
  });

  it('offers to retry after 10 seconds, then reads again with the focus on the title', async () => {
    vi.useFakeTimers({
      toFake: ['Date', 'setTimeout', 'clearTimeout'],
      now: NOW,
      shouldAdvanceTime: true,
    });
    openTestSession();
    const release = holdCalendarReads();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
    await renderWithRouter({ ui: <DashboardPage /> });
    await screen.findByText('Chargement des données…');

    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    await user.click(await screen.findByRole('button', { name: 'Réessayer' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Bonjour Camille' })).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des données…');
    expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull();
    release();
    expect(await screen.findByRole('link', { name: 'Voir le calendrier' })).toBeInTheDocument();
  });

  it('greets without a name and shows no figures without a session', async () => {
    await renderWithRouter({ ui: <DashboardPage /> });

    expect(screen.getByRole('heading', { level: 1, name: 'Bonjour' })).toBeInTheDocument();
    expect(screen.getByText('Jeudi 3 décembre 2026')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nouvelle publication' })).toBeNull();
    expect(screen.queryByRole('term')).toBeNull();
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });
});
