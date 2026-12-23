import { screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PostResponse } from '../../../../api/types';
import { problemResponse } from '../../../../mocks/auth/responses';
import { MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { MOCK_REVIEW_PROBLEMS } from '../../../../mocks/reviews/constants';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { toMockPost } from '../../../../mocks/posts/utils';
import { belowDesktopOnly, desktopOnly } from '../../../../styles/visibility.css';
import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { openTestSession } from '../../../../test/session';
import { PendingPostCard } from './PendingPostCard';

/** Time of the tests: Thursday 3 December 2026, 9:00 in Paris, as in the mockups. */
const NOW = Date.parse('2026-12-03T08:00:00Z');

/** "Nouvelles suspensions", which Hugo Martin submitted, as the API gives it. */
const SEED = MOCK_POST_SEEDS.find(({ status }) => status === 'pending_review');

/** The post to review. */
const POST: PostResponse | undefined = SEED && toMockPost({ seed: SEED, now: NOW });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('PendingPostCard', () => {
  it('renders nothing without props', async () => {
    const { container } = await renderWithRouter({ ui: <PendingPostCard /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the author, the post and when it goes out, as the Dashboard mockup', async () => {
    const { container } = await renderWithRouter({
      ui: <PendingPostCard post={POST} now={NOW} canApprove />,
    });

    expect(screen.getByRole('article', { name: 'Nouvelles suspensions' })).toBeInTheDocument();
    expect(screen.getByText('HM')).toBeInTheDocument();
    expect(screen.getByText('Hugo Martin · prévue le 10 déc. sur 3 comptes')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Valider' })).toHaveAccessibleDescription(
      'Nouvelles suspensions',
    );
    const review = screen.getByRole('link', { name: 'Relire' });
    expect(review).toHaveAccessibleDescription('Nouvelles suspensions');
    expect(review).toHaveAttribute('href', `/validation?publication=${POST?.id ?? ''}`);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('names the post at the level it is given, under the title of a card', async () => {
    await renderWithRouter({ ui: <PendingPostCard post={POST} now={NOW} headingLevel={3} /> });

    expect(
      screen.getByRole('heading', { level: 3, name: 'Nouvelles suspensions' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
  });

  it('offers only « Relire » to a member who does not approve posts', async () => {
    await renderWithRouter({ ui: <PendingPostCard post={POST} now={NOW} /> });

    expect(screen.queryByRole('button', { name: 'Valider' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Relire' })).toBeInTheDocument();
  });

  it('names an author who deleted their account, without initials', async () => {
    const post = POST && { ...POST, author: null };
    const { container } = await renderWithRouter({
      ui: <PendingPostCard post={post} now={NOW} />,
    });

    expect(container.querySelector('p')).toHaveTextContent(/^Un ancien membre · prévue le /u);
    expect(screen.queryByText('HM')).toBeNull();
  });

  it('names a post without title by its text, and leaves out what its line lacks', async () => {
    const post = POST && { ...POST, title: null, author: null, scheduled_at: null, targets: [] };
    const { container } = await renderWithRouter({
      ui: <PendingPostCard post={post} now={NOW} />,
    });

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      /^Nos nouvelles suspensions en verre soufflé/u,
    );
    expect(container.querySelector('p')).toHaveTextContent(/^(Un ancien membre)+$/u);
  });

  it('reads the day on the clock of the user, at the current time by default', async () => {
    await renderWithRouter({
      ui: <PendingPostCard post={POST} timeZone="Pacific/Kiritimati" />,
    });

    expect(screen.getByText('Hugo Martin · prévue le 10 déc. sur 3 comptes')).toBeInTheDocument();
  });

  it('approves the post, then tells it and goes away', async () => {
    openTestSession();
    const onApproved = vi.fn();
    await renderWithRouter({
      ui: <PendingPostCard post={POST} now={NOW} canApprove onApproved={onApproved} />,
    });

    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));

    await waitFor(() => {
      expect(onApproved).toHaveBeenCalledTimes(1);
    });
    expect(screen.queryByRole('article')).toBeNull();
  });

  it('waits while the approval is on its way', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.post(apiUrl('/posts/{post_id}/approve'), async () => {
        await gate;
        return problemResponse({ problem: MOCK_REVIEW_PROBLEMS.postNotPendingReview });
      }),
    );
    openTestSession();
    await renderWithRouter({ ui: <PendingPostCard post={POST} now={NOW} canApprove /> });

    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));

    expect(screen.getByRole('button', { name: 'Valider' })).toBeDisabled();
    release();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Valider' })).toBeEnabled();
    });
  });

  it('keeps the post when the API refuses the approval', async () => {
    openTestSession();
    const onApproved = vi.fn();
    const post = POST && { ...POST, id: '00000000-0000-4000-8000-000000000000' };
    await renderWithRouter({
      ui: <PendingPostCard post={post} now={NOW} canApprove onApproved={onApproved} />,
    });

    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Valider' })).toBeEnabled();
    });
    expect(onApproved).not.toHaveBeenCalled();
    expect(screen.getByRole('article')).toBeInTheDocument();
  });
  it('leaves the initials to a desktop, with a shorter line below, for sight only', async () => {
    await renderWithRouter({ ui: <PendingPostCard post={POST} now={NOW} canApprove /> });

    expect(screen.getByText('HM')).toHaveClass(desktopOnly);
    const compact = screen.getByText('Hugo Martin · 10 déc. · 3 comptes');
    expect(compact).toHaveClass(belowDesktopOnly);
    expect(compact).toHaveAttribute('aria-hidden', 'true');
  });
});
