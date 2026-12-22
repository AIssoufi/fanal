import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { sessionStore } from '../../../api/session/store';
import { DEMO_ACCOUNT } from '../../../mocks/auth/constants';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { PHONE_MEDIA } from '../../../styles/media';
import { findAxeViolations } from '../../../test/axe';
import { type MatchMediaMock, mockMatchMedia } from '../../../test/media';
import { renderApp } from '../../../test/router';
import {
  buildSessionResponse,
  openTestSession,
  openViewerTestSession,
} from '../../../test/session';
import { dotWithPosts } from './WeekStrip/WeekStrip.css';

/** Thursday 3 December 2026, 9 h in Paris, the day of the MobileCalendar mockup. */
const NOW = new Date('2026-12-03T08:00:00Z');

/**
 * Finds the section of the day chosen by its title.
 *
 * @param title « Aujourd’hui, jeudi 3 décembre ».
 * @returns The section.
 */
function daySection(title: string): HTMLElement {
  const section = screen.getByRole('heading', { level: 2, name: title }).closest('section');
  if (!(section instanceof HTMLElement)) {
    throw new Error(`No day ${title}.`);
  }
  return section;
}

/**
 * Lists the posts of the day chosen.
 *
 * @param title Title of the day.
 * @returns The text of each link.
 */
function dayEntries(title: string): string[] {
  return within(daySection(title))
    .queryAllByRole('link')
    .map((link) => link.textContent);
}

/**
 * Lists the days of the week that show a dot, as screen readers name them.
 *
 * @returns Their names.
 */
function daysWithDots(): (string | null)[] {
  return within(screen.getByRole('group', { name: 'Jours de la semaine' }))
    .getAllByRole('button')
    .filter((day) => day.querySelector(`.${dotWithPosts}`) !== null)
    .map((day) => day.lastElementChild?.textContent ?? null);
}

describe('PhoneCalendar', () => {
  let media: MatchMediaMock | undefined;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();
    media = mockMatchMedia([PHONE_MEDIA]);
  });

  afterEach(() => {
    media?.restore();
    media = undefined;
    vi.useRealTimers();
  });

  it('shows the week and the posts of today, as the MobileCalendar mockup', async () => {
    await renderApp({ path: '/calendrier' });

    expect(document.title).toBe('Fanal, calendrier');
    expect(screen.getByRole('heading', { level: 1, name: 'Décembre 2026' })).toBeInTheDocument();
    const today = screen.getByRole('button', { name: /^jeudi 3 décembre/u });
    expect(today).toHaveAttribute('aria-pressed', 'true');
    expect(today).toHaveAttribute('aria-current', 'date');
    await waitFor(() => {
      expect(dayEntries('Aujourd’hui, jeudi 3 décembre')).toEqual([
        '12:00Portrait de verrierProgrammée · LinkedIn',
        '18:00Soufflage en directProgrammée · TikTok',
      ]);
    });
    expect(daysWithDots()).toEqual([
      'mardi 1er décembre, 1 publication',
      'jeudi 3 décembre, 2 publications',
      'samedi 5 décembre, 2 publications',
    ]);
    expect(await findAxeViolations(screen.getByRole('main'))).toEqual([]);
  });

  it('chooses a day in place of the day before in the history, and offers to fill an empty one', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/calendrier' });
    await waitFor(() => {
      expect(dayEntries('Aujourd’hui, jeudi 3 décembre')).toHaveLength(2);
    });

    await user.click(screen.getByRole('button', { name: /^samedi 5 décembre/u }));

    expect(history.location.href).toBe('/calendrier?jour=2026-12-05');
    expect(history.length).toBe(1);
    expect(dayEntries('Samedi 5 décembre')).toEqual([
      '10:00Ouverture du week-endProgrammée · Facebook, X',
      '10:00Ouverture du week-endÉchec · Facebook, X',
    ]);

    await user.click(screen.getByRole('button', { name: /^mardi 1er décembre/u }));

    expect(dayEntries('Mardi 1er décembre')).toEqual([
      '09:30Coulisses de l’atelierPubliée · Facebook, LinkedIn',
    ]);

    await user.click(screen.getByRole('button', { name: /^vendredi 4 décembre/u }));

    const empty = daySection('Vendredi 4 décembre');
    expect(within(empty).getByText('Rien de prévu ce jour-là')).toBeInTheDocument();
    expect(within(empty).getByRole('link', { name: 'Programmer une publication' })).toHaveAttribute(
      'href',
      '/publier',
    );
  });

  it('moves a post of the day to another, the focus on the title of the day left', async () => {
    const user = userEvent.setup();
    await renderApp({ path: '/calendrier' });
    await user.click(
      await screen.findByRole('button', { name: /^Déplacer «\sPortrait de verrier/u }),
    );
    const date = screen.getByLabelText('Date');
    await user.clear(date);
    await user.type(date, '2026-12-04');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Déplacer' }));

    await waitFor(() => {
      expect(dayEntries('Aujourd’hui, jeudi 3 décembre')).toEqual([
        '18:00Soufflage en directProgrammée · TikTok',
      ]);
    });
    expect(
      screen.getByRole('heading', { level: 2, name: 'Aujourd’hui, jeudi 3 décembre' }),
    ).toHaveFocus();
    expect(daysWithDots()).toEqual(
      expect.arrayContaining([
        'jeudi 3 décembre, 1 publication',
        'vendredi 4 décembre, 1 publication',
      ]),
    );
  });

  it('has no « Déplacer » for a viewer', async () => {
    await openViewerTestSession();
    await renderApp({ path: '/calendrier' });
    await waitFor(() => {
      expect(dayEntries('Aujourd’hui, jeudi 3 décembre')).toHaveLength(2);
    });

    expect(screen.queryByRole('button', { name: /^Déplacer/u })).toBeNull();
  });

  it('goes to the Monday of the next week, and of the week before', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/calendrier' });

    await user.click(screen.getByRole('button', { name: 'Semaine suivante' }));

    expect(history.location.href).toBe('/calendrier?jour=2026-12-07');
    expect(screen.getByRole('button', { name: /^lundi 7 décembre/u })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await waitFor(() => {
      expect(daysWithDots()).toEqual([
        'mardi 8 décembre, 1 publication',
        'jeudi 10 décembre, 1 publication',
        'samedi 12 décembre, 1 publication',
      ]);
    });

    await user.click(screen.getByRole('button', { name: 'Semaine précédente' }));
    await user.click(screen.getByRole('button', { name: 'Semaine précédente' }));

    expect(history.location.href).toBe('/calendrier?jour=2026-11-23');
    expect(screen.getByRole('heading', { level: 1, name: 'Novembre 2026' })).toBeInTheDocument();
  });

  it('keeps the week on screen, busy, while the next one loads', async () => {
    const user = userEvent.setup();
    await renderApp({ path: '/calendrier' });
    await waitFor(() => {
      expect(dayEntries('Aujourd’hui, jeudi 3 décembre')).toHaveLength(2);
    });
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

    await user.click(screen.getByRole('button', { name: 'Semaine suivante' }));

    const day = daySection('Lundi 7 décembre');
    expect(day).toHaveAttribute('aria-busy', 'true');
    expect(daysWithDots()).toEqual([]);
    release();
    await waitFor(() => {
      expect(day).toHaveAttribute('aria-busy', 'false');
    });
  });

  it('offers no « Programmer une publication » to a viewer', async () => {
    sessionStore.getState().openSession({
      response: buildSessionResponse({ workspace: { ...DEMO_ACCOUNT.workspace, role: 'viewer' } }),
    });
    const user = userEvent.setup();
    await renderApp({ path: '/calendrier' });

    await user.click(screen.getByRole('button', { name: /^vendredi 4 décembre/u }));

    expect(screen.getByText('Rien de prévu ce jour-là')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Programmer une publication' })).toBeNull();
  });
});
