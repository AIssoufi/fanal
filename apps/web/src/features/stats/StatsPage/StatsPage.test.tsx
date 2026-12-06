import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { renderApp } from '../../../test/router';
import { openTestSession } from '../../../test/session';

/** Time of the tests: Thursday 3 December 2026, 9:00 in Paris, as in the mockups. */
const NOW = new Date('2026-12-03T08:00:00Z');

/**
 * Reads the key figures as their label and value, with plain spaces.
 *
 * @returns One entry per figure.
 */
function keyFigures(): string[][] {
  return screen
    .getAllByRole('term')
    .map((term) => [
      term.textContent,
      (term.nextElementSibling?.textContent ?? '').replace(/\s/gu, ' '),
    ]);
}

/**
 * Finds the line about the data under the title.
 *
 * @returns Its paragraph.
 */
function dataLine(): HTMLElement {
  return screen.getByText(/^Données de démonstration/u);
}

/**
 * Finds a button of the periods.
 *
 * @param name Name of the period, such as "7 jours".
 * @returns The button.
 */
function periodButton(name: string): HTMLElement {
  return within(screen.getByRole('group', { name: 'Période' })).getByRole('button', { name });
}

describe('StatsPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the 30 days of the mockup', async () => {
    await renderApp({ path: '/statistiques' });

    expect(document.title).toBe('Fanal, statistiques');
    const main = screen.getByRole('main');
    expect(screen.getByRole('heading', { level: 1, name: 'Statistiques' })).toBeInTheDocument();
    expect(dataLine()).toHaveTextContent('Données de démonstration · 30 derniers jours');
    expect(periodButton('30 jours')).toHaveAttribute('aria-pressed', 'true');
    expect(keyFigures()).toEqual([
      ['Publications', '38'],
      ['Impressions', '52 400'],
      ['Interactions', '2 310'],
      ['Taux d’interaction', '4,4 %'],
    ]);
    expect(within(main).getByText('sur 5 comptes')).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: 'Interactions par semaine sur les 30 derniers jours, de 380 à 510.',
      }),
    ).toBeInTheDocument();
    expect(within(main).getByText('Coulisses de l’atelier')).toBeInTheDocument();
    expect(screen.getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual([
      'fFacebook',
      'inLinkedIn',
      'XX',
      'YTYouTube',
      'TTTikTok',
    ]);
    expect(
      within(screen.getByRole('list', { name: 'Par réseau' })).getAllByRole('listitem'),
    ).toHaveLength(5);
    expect(await findAxeViolations(main)).toEqual([]);
  });

  it('shows the figures of another period once the API answers', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/statistiques' });
    const steps = history.length;

    await user.click(periodButton('7 jours'));

    // The period stays in the address, without a new step of the history.
    expect(history.location.search).toBe('?periode=7j');
    expect(history.length).toBe(steps);

    await waitFor(() => {
      expect(dataLine()).toHaveTextContent('Données de démonstration · 7 derniers jours');
    });
    await waitFor(() => {
      expect(keyFigures()[0]).toEqual(['Publications', '9']);
    });
    expect(periodButton('7 jours')).toHaveAttribute('aria-pressed', 'true');
    expect(periodButton('30 jours')).toHaveAttribute('aria-pressed', 'false');
    expect(
      screen.getByRole('img', {
        name: 'Interactions par jour sur les 7 derniers jours, de 35 à 113.',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Par jour')).toBeInTheDocument();

    await user.click(periodButton('3 mois'));

    await waitFor(() => {
      expect(keyFigures()[0]).toEqual(['Publications', '104']);
    });
    expect(screen.getByText('S36')).toBeInTheDocument();
    expect(dataLine()).toHaveTextContent('Données de démonstration · 3 derniers mois');
  });

  it('opens the period of the address', async () => {
    await renderApp({ path: '/statistiques?periode=90j' });

    await waitFor(() => {
      expect(keyFigures()[0]).toEqual(['Publications', '104']);
    });
    expect(periodButton('3 mois')).toHaveAttribute('aria-pressed', 'true');
    expect(dataLine()).toHaveTextContent('Données de démonstration · 3 derniers mois');
  });

  it.each(['1an', '7d', ''])('opens the 30 days for the period %j', async (periode) => {
    await renderApp({ path: `/statistiques?periode=${periode}` });

    expect(periodButton('30 jours')).toHaveAttribute('aria-pressed', 'true');
    expect(keyFigures()[0]).toEqual(['Publications', '38']);
  });

  it('keeps the figures of the period on screen, dimmed, while another one loads', async () => {
    const user = userEvent.setup();
    let answer: (() => void) | undefined;
    await renderApp({ path: '/statistiques' });
    server.use(
      http.get(apiUrl('/stats'), async () => {
        await new Promise<void>((resolve) => {
          answer = resolve;
        });
        return undefined;
      }),
    );

    await user.click(periodButton('7 jours'));

    const figures = screen.getAllByRole('term')[0]?.closest('[aria-busy]');
    await waitFor(() => {
      expect(figures).toHaveAttribute('aria-busy', 'true');
    });
    expect(keyFigures()[0]).toEqual(['Publications', '38']);

    answer?.();
    await waitFor(() => {
      expect(keyFigures()[0]).toEqual(['Publications', '9']);
    });
    expect(figures).toHaveAttribute('aria-busy', 'false');
  });

  it('shows the server error page when the figures cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    server.use(http.get(apiUrl('/stats'), () => new HttpResponse(null, { status: 500 })));

    await renderApp({ path: '/statistiques' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fanal ne répond pas pour le moment' }),
    ).toBeInTheDocument();
  });
});
