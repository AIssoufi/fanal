import { screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PostResponse } from '../../../../api/types';
import { MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { toMockPost } from '../../../../mocks/posts/utils';
import { belowDesktopOnly, desktopOnly } from '../../../../styles/visibility.css';
import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { getSectionByHeading } from '../../../../test/sections';
import { openTestSession } from '../../../../test/session';
import { PendingCard } from './PendingCard';

/** Time of the tests: Thursday 3 December 2026, 9:00 in Paris, as in the mockups. */
const NOW = Date.parse('2026-12-03T08:00:00Z');

/** Posts of the mocks that wait for a review: « Nouvelles suspensions », « Montage d’une suspension ». */
const PENDING_POSTS: PostResponse[] = MOCK_POST_SEEDS.filter(
  ({ status }) => status === 'pending_review',
).map((seed) => toMockPost({ seed, now: NOW }));

describe('PendingCard', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('lists the posts to review of the Dashboard mockup, to approve or read them', async () => {
    const { container } = await renderWithRouter({
      ui: <PendingCard posts={PENDING_POSTS} now={NOW} />,
    });

    const card = getSectionByHeading({ name: 'À valider' });
    expect(within(card).getByText('2 publications')).toBeInTheDocument();
    expect(
      within(card)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(['Nouvelles suspensions', 'Montage d’une suspension']);
    expect(
      within(card).getByText('Hugo Martin · prévue le 12 déc. sur YouTube'),
    ).toBeInTheDocument();
    expect(within(card).getAllByRole('button', { name: 'Valider' })).toHaveLength(2);
    expect(within(card).getAllByRole('link', { name: 'Relire' })).toHaveLength(2);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('approves a post, which leaves the card, and tells it', async () => {
    openTestSession();
    const user = userEvent.setup();
    const onApproved = vi.fn();
    await renderWithRouter({
      ui: <PendingCard posts={PENDING_POSTS} now={NOW} onApproved={onApproved} />,
    });

    const [first] = screen.getAllByRole('button', { name: 'Valider' });
    if (!first) {
      throw new Error('The card lacks « Valider ».');
    }
    await user.click(first);

    expect(await screen.findAllByRole('heading', { level: 3 })).toHaveLength(1);
    expect(onApproved).toHaveBeenCalledOnce();
  });

  it('says that nothing waits without posts', async () => {
    await renderWithRouter({ ui: <PendingCard /> });

    expect(screen.getByText('Aucune')).toBeInTheDocument();
    expect(screen.getByText('Tout est validé. Rien en attente.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
  });
  it('writes « · 2 » after the title on a tablet or a phone, and takes the class it is given', async () => {
    await renderWithRouter({
      ui: <PendingCard posts={PENDING_POSTS} now={NOW} className="pending" />,
    });

    const card = getSectionByHeading({ name: 'À valider' });
    expect(card).toHaveClass('pending');
    expect(card.classList.length).toBeGreaterThan(2);
    expect(within(card).getByText('2 publications')).toHaveClass(desktopOnly);
    expect(within(card).getByText('· 2')).toHaveClass(belowDesktopOnly);
  });

  it('says « Tout est validé. » on a tablet or a phone without posts, and « · 0 »', async () => {
    await renderWithRouter({ ui: <PendingCard posts={[]} /> });

    expect(screen.getByText('Tout est validé.')).toHaveClass(belowDesktopOnly);
    expect(screen.getByText('Tout est validé.')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('· 0')).toBeInTheDocument();
  });
});
