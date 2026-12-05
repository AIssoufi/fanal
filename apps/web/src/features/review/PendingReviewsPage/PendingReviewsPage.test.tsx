import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { renderApp } from '../../../test/router';
import { openTestSession, openViewerTestSession } from '../../../test/session';

/** Time of the tests: Thursday 3 December 2026, 9:00 in Paris, as in the mockups. */
const NOW = new Date('2026-12-03T08:00:00Z');

/**
 * Gives how many posts wait, above the list, apart from the toasts.
 *
 * @returns The line of the count.
 */
function pendingCount(): HTMLElement {
  return within(screen.getByRole('main')).getByRole('status');
}

/**
 * Gives a post of the list.
 *
 * @param name Its name.
 * @returns Its card.
 */
function listedPost(name: string): HTMLElement {
  return screen.getByRole('article', { name });
}

/**
 * Gives the posts of the list, as they read.
 *
 * @returns The name of each post, in its order.
 */
function listedPosts(): string[] {
  return screen
    .queryAllByRole('article')
    .map((post) => within(post).getByRole('heading', { level: 2 }).textContent);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('PendingReviewsPage', () => {
  it('lists the posts to review, the soonest first, as the « À valider » card', async () => {
    openTestSession();

    await renderApp({ path: '/validation' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Publications à valider' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Fanal, publications à valider');
    expect(pendingCount()).toHaveTextContent('2 publications');
    expect(listedPosts()).toEqual(['Nouvelles suspensions', 'Montage d’une suspension']);
    expect(screen.getByText('Hugo Martin · prévue le 12 déc. sur YouTube')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Valider' })).toHaveLength(2);
    expect(await findAxeViolations(screen.getByRole('main'))).toEqual([]);
  });

  it('approves a post from the list, then tells it and puts the focus on the title', async () => {
    openTestSession();
    await renderApp({ path: '/validation' });
    const user = userEvent.setup();

    await user.click(
      within(listedPost('Nouvelles suspensions')).getByRole('button', { name: 'Valider' }),
    );

    expect(await screen.findByText('Publication validée')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Publications à valider' })).toHaveFocus();
    await waitFor(() => {
      expect(pendingCount()).toHaveTextContent('1 publication');
    });
    expect(listedPosts()).toEqual(['Montage d’une suspension']);
    expect(screen.getByRole('link', { name: 'Publications à valider 1' })).toBeInTheDocument();
  });

  it('opens the Review screen of a post', async () => {
    openTestSession();
    const { history } = await renderApp({ path: '/validation' });
    const user = userEvent.setup();

    await user.click(
      within(listedPost('Nouvelles suspensions')).getByRole('link', { name: 'Relire' }),
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Nouvelles suspensions' }),
    ).toBeInTheDocument();
    expect(history.location.search).toMatch(/^\?publication=3f0a1b2c-0010-/u);
  });

  it('says that all is approved when no post waits', async () => {
    server.use(http.get(apiUrl('/posts'), () => HttpResponse.json({ items: [] })));
    openTestSession();

    await renderApp({ path: '/validation' });

    expect(pendingCount()).toHaveTextContent('Aucune');
    expect(screen.getByText('Tout est validé. Rien en attente.')).toBeInTheDocument();
    expect(within(screen.getByRole('main')).queryByRole('list')).toBeNull();
    expect(listedPosts()).toEqual([]);
  });

  it('lets a viewer read the list without approving', async () => {
    await openViewerTestSession();

    await renderApp({ path: '/validation' });

    expect(listedPosts()).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Valider' })).toBeNull();
    expect(screen.queryByRole('link', { name: /Publications à valider/u })).toBeNull();
  });

  it('waits without a list when the API fails, then shows it once it answers', async () => {
    server.use(
      http.get(apiUrl('/posts'), () => new HttpResponse(null, { status: 404 }), { once: true }),
    );
    openTestSession();

    await renderApp({ path: '/validation' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Publications à valider' }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(listedPosts()).toHaveLength(2);
    });
  });
});
