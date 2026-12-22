import { act, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { POSTS_QUERY_KEY } from '../../../api/constants';
import { movePost } from '../../../api/posts';
import { sessionStore } from '../../../api/session/store';
import { DEMO_ACCOUNT } from '../../../mocks/auth/constants';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { TABLET_ONLY_MEDIA } from '../../../styles/media';
import { findAxeViolations } from '../../../test/axe';
import { type MatchMediaMock, mockMatchMedia } from '../../../test/media';
import { renderApp } from '../../../test/router';
import {
  buildSessionResponse,
  openTestSession,
  openViewerTestSession,
} from '../../../test/session';

/** Thursday 3 December 2026, 9 h in Paris, the day of the Calendar mockup. */
const NOW = new Date('2026-12-03T08:00:00Z');

/** « À venir » of the Calendar mockup, as the posts of the mocks fill it. */
const UPCOMING = [
  'jeu.3Portrait de verrier12 h 00 · LinkedIn',
  'jeu.3Soufflage en direct18 h 00 · TikTok',
  'sam.5Ouverture du week-end10 h 00 · Facebook, X',
  'mar.8Fil\u00a0: 5 étapes du verre soufflé09 h 00 · X',
  'jeu.10Nouvelles suspensions09 h 30 · Facebook, LinkedIn, X',
  'sam.12Montage d’une suspension14 h 00 · YouTube',
];

/**
 * Finds a day of the grid by its name.
 *
 * @param name The day in full, « jeudi 3 décembre ».
 * @returns Its cell.
 */
function dayCell(name: string): HTMLElement {
  const cell = screen.getByText(name).closest('li');
  if (!(cell instanceof HTMLElement)) {
    throw new Error(`No day ${name}.`);
  }
  return cell;
}

/**
 * Lists the posts of a day, by the text of their links, without their network badges.
 *
 * @param name The day in full, « jeudi 3 décembre ».
 * @returns The time, the state and the title of each post of the day.
 */
function eventsOf(name: string): string[] {
  return within(dayCell(name))
    .queryAllByRole('link')
    .map((link) => {
      const text = link.cloneNode(true);
      if (text instanceof HTMLElement) {
        for (const badge of text.querySelectorAll('[role="img"]')) {
          badge.remove();
        }
      }
      return text.textContent ?? '';
    });
}

/**
 * Lists the network badges of the posts of a day.
 *
 * @param name The day in full, « jeudi 3 décembre ».
 * @returns The name of each badge, post after post.
 */
function networksOf(name: string): (string | null)[] {
  return within(dayCell(name))
    .queryAllByRole('img')
    .map((badge) => badge.getAttribute('aria-label'));
}

/**
 * Reads a counter of the month.
 *
 * @param label « Programmées », « Brouillons » or « Publiées ».
 * @returns Its figure.
 */
function counter(label: string): string | undefined {
  const main = screen.getByRole('main');
  return within(main).getByText(label).previousElementSibling?.textContent;
}

/**
 * Lists « À venir ».
 *
 * @returns The text of each upcoming post.
 */
function upcomingItems(): string[] {
  const upcoming = screen.getByRole('heading', { level: 2, name: 'À venir' }).closest('section');
  if (!(upcoming instanceof HTMLElement)) {
    throw new Error('No «\u00a0À venir\u00a0».');
  }
  return within(upcoming)
    .queryAllByRole('listitem')
    .map((item) => item.textContent);
}

/**
 * Waits for the posts of the month to show.
 */
async function waitForPosts(): Promise<void> {
  await waitFor(() => {
    expect(eventsOf('jeudi 3 décembre')).toHaveLength(2);
  });
}

describe('CalendarPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the month of the Calendar mockup, with its posts, its counters and « À venir »', async () => {
    await renderApp({ path: '/calendrier' });

    expect(document.title).toBe('Fanal, calendrier');
    const main = screen.getByRole('main');
    expect(within(main).getByText('Planification')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Décembre 2026' })).toBeInTheDocument();
    expect(dayCell('jeudi 3 décembre')).toHaveAttribute('aria-current', 'date');
    await waitForPosts();
    expect(eventsOf('mardi 1er décembre')).toEqual(['09:30 · PubliéeCoulisses de l’atelier']);
    expect(eventsOf('jeudi 3 décembre')).toEqual([
      '12:00 · ProgramméePortrait de verrier',
      '18:00 · ProgramméeSoufflage en direct',
    ]);
    expect(eventsOf('samedi 5 décembre')).toEqual([
      '10:00 · ProgramméeOuverture du week-end',
      '10:00 · ÉchecOuverture du week-end',
    ]);
    expect(eventsOf('jeudi 10 décembre')).toEqual(['09:30 · À validerNouvelles suspensions']);
    expect(eventsOf('jeudi 31 décembre')).toEqual(['16:00 · BrouillonBonne année 2027']);
    expect(networksOf('jeudi 31 décembre')).toEqual(['Facebook', 'LinkedIn', 'TikTok', 'X']);
    expect(eventsOf('lundi 30 novembre')).toEqual([]);
    // The two posts to review of the month count in no counter.
    expect(counter('Programmées')).toBe('6');
    expect(counter('Brouillons')).toBe('3');
    expect(counter('Publiées')).toBe('1');
    expect(upcomingItems()).toEqual(UPCOMING);
    expect(within(main).getByRole('link', { name: 'Nouvelle publication' })).toHaveAttribute(
      'href',
      '/publier',
    );
    expect(screen.getByRole('button', { name: 'Mois' })).toHaveAttribute('aria-pressed', 'true');
    expect(await findAxeViolations(main)).toEqual([]);
  });

  it('opens the week of a post, which it details', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/calendrier' });
    await waitForPosts();

    await user.click(within(dayCell('jeudi 10 décembre')).getByRole('link'));

    expect(history.location.href).toBe(
      '/calendrier?vue=semaine&jour=2026-12-10&publication=3f0a1b2c-0010-4d5e-9f60-718293a4b5c6',
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Semaine du 7 décembre' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Nouvelles suspensions' }),
    ).toBeInTheDocument();
  });

  it('hides the posts of a network, then shows them again', async () => {
    const user = userEvent.setup();
    await renderApp({ path: '/calendrier' });
    await waitForPosts();

    await user.click(screen.getByRole('button', { name: 'X' }));

    expect(screen.getByRole('button', { name: 'X' })).toHaveAttribute('aria-pressed', 'false');
    expect(eventsOf('mardi 8 décembre')).toEqual([]);
    expect(networksOf('samedi 5 décembre')).toEqual(['Facebook', 'Facebook']);
    expect(counter('Brouillons')).toBe('2');
    expect(upcomingItems()).toContain('sam.5Ouverture du week-end10 h 00 · Facebook');

    await user.click(screen.getByRole('button', { name: 'X' }));

    expect(eventsOf('mardi 8 décembre')).toEqual([
      '09:00 · BrouillonFil\u00a0: 5 étapes du verre soufflé',
    ]);
    expect(upcomingItems()).toEqual(UPCOMING);
  });

  it('shows a move without a reload, the hidden networks still hidden', async () => {
    const user = userEvent.setup();
    const { queryClient } = await renderApp({ path: '/calendrier' });
    await waitForPosts();
    await user.click(screen.getByRole('button', { name: 'X' }));
    const programmed = counter('Programmées');

    await movePost({
      postId: '3f0a1b2c-0008-4d5e-9f60-718293a4b5c6',
      scheduledAt: '2027-01-14T11:00:00Z',
      seenScheduledAt: '2026-12-03T11:00:00Z',
    });
    await act(() => queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] }));

    await waitFor(() => {
      expect(eventsOf('jeudi 3 décembre')).toEqual(['18:00 · ProgramméeSoufflage en direct']);
    });
    expect(counter('Programmées')).toBe(String(Number(programmed) - 1));
    expect(upcomingItems()[0]).toBe('jeu.3Soufflage en direct18 h 00 · TikTok');
    expect(eventsOf('mardi 8 décembre')).toEqual([]);
  });

  it('goes from month to month, then back to today', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/calendrier' });
    await waitForPosts();

    await user.click(screen.getByRole('button', { name: 'Mois suivant' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Janvier 2027' }),
    ).toBeInTheDocument();
    expect(history.location.href).toBe('/calendrier?jour=2027-01-01');
    await waitFor(() => {
      expect(counter('Brouillons')).toBe('0');
    });
    expect(screen.queryByText('jeudi 3 décembre')).toBeNull();
    expect(screen.queryByRole('listitem', { current: 'date' })).toBeNull();
    expect(upcomingItems()).toEqual([]);
    expect(screen.getByText('Rien de prévu d’ici la fin du mois.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Mois précédent' }));
    await user.click(screen.getByRole('button', { name: 'Mois précédent' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Novembre 2026' }),
    ).toBeInTheDocument();
    expect(history.location.href).toBe('/calendrier?jour=2026-11-01');
    // Today ends the last week of November, without its posts, which belong to December.
    expect(dayCell('jeudi 3 décembre')).toHaveAttribute('aria-current', 'date');
    expect(eventsOf('jeudi 3 décembre')).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Aujourd’hui' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Décembre 2026' }),
    ).toBeInTheDocument();
    expect(history.location.href).toBe('/calendrier');
    await waitForPosts();
  });

  it('opens the month of the day in the address', async () => {
    await renderApp({ path: '/calendrier?jour=2027-02-14' });

    expect(screen.getByRole('heading', { level: 1, name: 'Février 2027' })).toBeInTheDocument();
    expect(screen.getByText('lundi 1er février')).toBeInTheDocument();
  });

  it('switches to the week of the day shown', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/calendrier?jour=2027-01-20' });

    await user.click(screen.getByRole('button', { name: 'Semaine' }));

    expect(history.location.href).toBe('/calendrier?vue=semaine&jour=2027-01-20');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Semaine du 18 janvier' }),
    ).toBeInTheDocument();
  });

  it('keeps the month on screen, busy, while the next one loads', async () => {
    const user = userEvent.setup();
    await renderApp({ path: '/calendrier' });
    await waitForPosts();
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.get(apiUrl('/calendar'), async () => {
        await gate;
        return HttpResponse.json({ items: [] });
      }),
    );

    await user.click(screen.getByRole('button', { name: 'Mois suivant' }));

    const grid = screen.getByRole('region', { name: 'Calendrier du mois' });
    expect(grid).toHaveAttribute('aria-busy', 'true');
    expect(counter('Programmées')).toBe('6');
    release();
    await waitFor(() => {
      expect(grid).toHaveAttribute('aria-busy', 'false');
    });
    expect(counter('Programmées')).toBe('0');
  });

  it('reads the calendar without « Nouvelle publication » for a viewer', async () => {
    sessionStore.getState().openSession({
      response: buildSessionResponse({ workspace: { ...DEMO_ACCOUNT.workspace, role: 'viewer' } }),
    });
    await renderApp({ path: '/calendrier' });
    await waitForPosts();

    const main = screen.getByRole('main');
    expect(within(main).queryByRole('link', { name: 'Nouvelle publication' })).toBeNull();
    expect(counter('Programmées')).toBe('6');
  });

  it('shows the server error page when the calendar cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    server.use(http.get(apiUrl('/calendar'), () => new HttpResponse(null, { status: 500 })));

    await renderApp({ path: '/calendrier' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fanal ne répond pas pour le moment' }),
    ).toBeInTheDocument();
  });

  describe('on a tablet', () => {
    let media: MatchMediaMock | undefined;

    beforeEach(() => {
      media = mockMatchMedia([TABLET_ONLY_MEDIA]);
    });

    afterEach(() => {
      media?.restore();
      media = undefined;
    });

    /**
     * Lists the posts of the panel of the day chosen.
     *
     * @param title Title of the panel.
     * @returns The text of each link.
     */
    function panelEntries(title: string): string[] {
      const panel = screen.getByRole('heading', { level: 2, name: title }).closest('section');
      if (!(panel instanceof HTMLElement)) {
        throw new Error(`No panel ${title}.`);
      }
      return within(panel)
        .queryAllByRole('link')
        .map((link) => link.textContent);
    }

    it('shows the month of the TabletCalendar mockup and the posts of today', async () => {
      await renderApp({ path: '/calendrier' });

      const main = screen.getByRole('main');
      expect(screen.getByRole('heading', { level: 1, name: 'Décembre 2026' })).toBeInTheDocument();
      expect(within(main).queryByText('Planification')).toBeNull();
      expect(within(main).queryByRole('button', { name: 'Aujourd’hui' })).toBeNull();
      expect(within(main).queryByRole('button', { name: 'X' })).toBeNull();
      expect(within(main).queryByText('À venir')).toBeNull();
      const today = screen.getByRole('button', { name: /^jeudi 3 décembre/u });
      expect(today).toHaveAttribute('aria-pressed', 'true');
      expect(today).toHaveAttribute('aria-current', 'date');
      await waitFor(() => {
        expect(panelEntries('Aujourd’hui, jeudi 3 décembre')).toEqual([
          '12:00Portrait de verrierProgrammée · LinkedIn',
          '18:00Soufflage en directProgrammée · TikTok',
        ]);
      });
      expect(await findAxeViolations(main)).toEqual([]);
    });

    it('moves a post of the day to another, the focus on the title of the day left', async () => {
      const user = userEvent.setup();
      await renderApp({ path: '/calendrier' });
      await user.click(
        await screen.findByRole('button', { name: /^Déplacer «\sPortrait de verrier/u }),
      );
      const date = screen.getByLabelText('Date');
      await user.clear(date);
      await user.type(date, '2026-12-07');
      await user.click(
        within(screen.getByRole('dialog')).getByRole('button', { name: 'Déplacer' }),
      );

      await waitFor(() => {
        expect(panelEntries('Aujourd’hui, jeudi 3 décembre')).toEqual([
          '18:00Soufflage en directProgrammée · TikTok',
        ]);
      });
      expect(
        screen.getByRole('heading', { level: 2, name: 'Aujourd’hui, jeudi 3 décembre' }),
      ).toHaveFocus();
      await user.click(screen.getByRole('button', { name: /^lundi 7 décembre/u }));
      expect(panelEntries('Lundi 7 décembre')).toHaveLength(1);
    });

    it('has no « Déplacer » for a viewer', async () => {
      await openViewerTestSession();
      await renderApp({ path: '/calendrier' });
      await waitFor(() => {
        expect(panelEntries('Aujourd’hui, jeudi 3 décembre')).toHaveLength(2);
      });

      expect(screen.queryByRole('button', { name: /^Déplacer/u })).toBeNull();
    });

    it('chooses a day, whose posts it lists, in place of the day before in the history', async () => {
      const user = userEvent.setup();
      const { history } = await renderApp({ path: '/calendrier' });
      await waitFor(() => {
        expect(panelEntries('Aujourd’hui, jeudi 3 décembre')).toHaveLength(2);
      });

      await user.click(screen.getByRole('button', { name: /^samedi 5 décembre/u }));

      expect(history.location.href).toBe('/calendrier?jour=2026-12-05');
      expect(history.length).toBe(1);
      expect(screen.getByRole('button', { name: /^samedi 5 décembre/u })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(panelEntries('Samedi 5 décembre')).toEqual([
        '10:00Ouverture du week-endProgrammée · Facebook, X',
        '10:00Ouverture du week-endÉchec · Facebook, X',
      ]);

      await user.click(screen.getByRole('button', { name: /^lundi 7 décembre/u }));

      expect(
        screen.getByRole('heading', { level: 2, name: 'Lundi 7 décembre' }),
      ).toBeInTheDocument();
      expect(screen.getByText('Rien de prévu ce jour-là.')).toBeInTheDocument();
    });

    it('shows every post once the window narrows, whatever the networks hidden before', async () => {
      const user = userEvent.setup();
      media?.setMatching([]);
      await renderApp({ path: '/calendrier' });
      await waitForPosts();
      await user.click(screen.getByRole('button', { name: 'X' }));
      expect(eventsOf('mardi 8 décembre')).toEqual([]);

      act(() => {
        media?.setMatching([TABLET_ONLY_MEDIA]);
      });

      expect(screen.getByRole('button', { name: /^mardi 8 décembre/u })).toHaveTextContent(
        'Fil : 5 étapes du verre soufflé',
      );
      expect(screen.queryByRole('button', { name: 'X' })).toBeNull();
    });

    it('opens the week of a post of the day chosen', async () => {
      const user = userEvent.setup();
      const { history } = await renderApp({ path: '/calendrier?jour=2026-12-10' });

      const link = await screen.findByRole('link', { name: /Nouvelles suspensions/ });
      await user.click(link);

      expect(history.location.href).toBe(
        '/calendrier?vue=semaine&jour=2026-12-10&publication=3f0a1b2c-0010-4d5e-9f60-718293a4b5c6',
      );
    });
  });
});
