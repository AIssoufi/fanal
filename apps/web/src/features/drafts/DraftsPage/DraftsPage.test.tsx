import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { sessionStore } from '../../../api/session/store';
import { DEMO_ACCOUNT } from '../../../mocks/auth/constants';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { renderApp } from '../../../test/router';
import { buildSessionResponse, openTestSession } from '../../../test/session';

/** Time of the tests: Thursday 3 December 2026, 9:00 in Paris, as in the mockups. */
const NOW = new Date('2026-12-03T08:00:00Z');

/** Titles of the drafts of the mockup, the most recent changes first. */
const DRAFTS_BY_CHANGE = [
  'Fil\u00a0: 5 étapes du verre soufflé',
  'Live depuis l’atelier',
  'Témoignage client\u00a0: la suspension Opaline',
  'Bonne année 2027',
];

/**
 * Reads the titles of the listed drafts, in order.
 *
 * @returns The titles.
 */
function listedTitles(): string[] {
  return screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
}

/**
 * Finds the card of a draft by its title.
 *
 * @param title Title of the draft.
 * @returns The list item of the draft.
 */
function cardOf(title: string): HTMLElement {
  const card = screen.getByRole('heading', { level: 2, name: title }).closest('li');
  if (!card) {
    throw new Error(`The card of ${title} is missing.`);
  }
  return card;
}

/**
 * Finds the "Brouillons" entry of the sidebar, whose name ends with the count.
 *
 * @returns The link of the sidebar.
 */
function sidebarDraftsLink(): HTMLElement {
  const [sidebar] = screen.getAllByRole('navigation', { name: 'Navigation principale' });
  if (!sidebar) {
    throw new Error('The sidebar is missing.');
  }
  return within(sidebar).getByRole('link', { name: /^Brouillons/ });
}

describe('DraftsPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('lists the drafts of the mockup, the most recent changes first', async () => {
    await renderApp({ path: '/brouillons' });

    expect(document.title).toBe('Fanal, brouillons');
    const main = screen.getByRole('main');
    expect(within(main).getByText('Publications')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Brouillons' })).toBeInTheDocument();
    expect(within(main).getByRole('link', { name: 'Nouvelle publication' })).toHaveAttribute(
      'href',
      '/publier',
    );
    expect(await screen.findByText('4 brouillons')).toBeInTheDocument();
    expect(listedTitles()).toEqual(DRAFTS_BY_CHANGE);
    expect(
      within(cardOf('Live depuis l’atelier')).getByText('Jeudi 17 décembre, 17 h 30'),
    ).toBeInTheDocument();
    expect(
      within(cardOf('Live depuis l’atelier')).getByText('Modifié hier par Hugo Martin'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Ouverture du week-end')).toBeNull();
    await waitFor(() => {
      expect(sidebarDraftsLink()).toHaveTextContent('4');
    });
    expect(await findAxeViolations(main)).toEqual([]);
  });

  it('searches the drafts by title or text once the typing pauses', async () => {
    const user = userEvent.setup();
    await renderApp({ path: '/brouillons' });
    await screen.findByText('4 brouillons');

    await user.type(screen.getByRole('searchbox', { name: 'Rechercher un brouillon' }), 'OPALINE');

    expect(await screen.findByText('2 brouillons')).toBeInTheDocument();
    expect(listedTitles()).toEqual([
      'Live depuis l’atelier',
      'Témoignage client\u00a0: la suspension Opaline',
    ]);

    await user.clear(screen.getByRole('searchbox'));
    await user.type(screen.getByRole('searchbox'), 'lampadaire');

    expect(
      await screen.findByText(
        'Aucun brouillon ne correspond. Essayez un autre mot ou créez une nouvelle publication.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Aucun brouillon')).toBeInTheDocument();
    expect(screen.queryAllByRole('heading', { level: 2 })).toEqual([]);

    await user.clear(screen.getByRole('searchbox'));

    expect(await screen.findByText('4 brouillons')).toBeInTheDocument();
  });

  it('sorts the drafts by planned date, the drafts without date last', async () => {
    const user = userEvent.setup();
    await renderApp({ path: '/brouillons' });
    await screen.findByText('4 brouillons');

    await user.click(screen.getByRole('button', { name: 'Par date prévue' }));

    await waitFor(() => {
      expect(listedTitles()).toEqual([
        'Fil\u00a0: 5 étapes du verre soufflé',
        'Live depuis l’atelier',
        'Bonne année 2027',
        'Témoignage client\u00a0: la suspension Opaline',
      ]);
    });
    expect(screen.getByRole('button', { name: 'Par date prévue' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('keeps a draft when the user changes their mind', async () => {
    const user = userEvent.setup();
    await renderApp({ path: '/brouillons' });
    await screen.findByText('4 brouillons');

    await user.click(
      within(cardOf('Live depuis l’atelier')).getByRole('button', { name: 'Supprimer' }),
    );
    const dialog = screen.getByRole('alertdialog', {
      name: 'Supprimer le brouillon «\u00a0Live depuis l’atelier\u00a0»\u00a0?',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Garder le brouillon' }));

    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(listedTitles()).toEqual(DRAFTS_BY_CHANGE);
  });

  it('deletes a draft after its confirmation, then counts again', async () => {
    const user = userEvent.setup();
    await renderApp({ path: '/brouillons' });
    await screen.findByText('4 brouillons');

    await user.click(
      within(cardOf('Live depuis l’atelier')).getByRole('button', { name: 'Supprimer' }),
    );
    const dialog = screen.getByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: 'Supprimer' }));

    expect(await screen.findByText('Brouillon supprimé.')).toBeInTheDocument();
    expect(await screen.findByText('3 brouillons')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Live depuis l’atelier' })).toBeNull();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: 'Brouillons' })).toHaveFocus();
    await waitFor(() => {
      expect(sidebarDraftsLink()).toHaveTextContent('3');
    });
  });

  it('reads the drafts without the buttons that change them for a viewer', async () => {
    sessionStore.getState().openSession({
      response: buildSessionResponse({ workspace: { ...DEMO_ACCOUNT.workspace, role: 'viewer' } }),
    });
    await renderApp({ path: '/brouillons' });
    await screen.findByText('4 brouillons');

    const main = screen.getByRole('main');
    expect(within(main).queryByRole('link', { name: 'Nouvelle publication' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Reprendre' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Supprimer' })).toBeNull();
    expect(listedTitles()).toEqual(DRAFTS_BY_CHANGE);
  });

  it('shows the server error page when the drafts cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    server.use(http.get(apiUrl('/posts'), () => new HttpResponse(null, { status: 500 })));

    await renderApp({ path: '/brouillons' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fanal ne répond pas pour le moment' }),
    ).toBeInTheDocument();
  });
});
