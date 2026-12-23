import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { PostResponse } from '../../../../api/types';
import { MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { toMockPost } from '../../../../mocks/posts/utils';
import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { DraftCard, type DraftCardProps } from './DraftCard';

/** Badges of the networks, hidden from assistive technologies, which show their abbreviation. */
const HIDDEN_BADGES = '[aria-hidden="true"]';

/** Time of the display: Thursday 3 December 2026, 9:00 in Paris, as in the mockups. */
const NOW = new Date('2026-12-03T08:00:00Z');

/**
 * Builds a post of the mocks, as `GET /posts` answers it at {@link NOW}.
 *
 * @param index Rank of the post among the seeds of the mocks.
 * @returns The post.
 */
function mockPost(index: number): PostResponse {
  const seed = MOCK_POST_SEEDS[index];
  if (!seed) {
    throw new Error(`No seed at ${String(index)}.`);
  }
  return toMockPost({ seed, now: NOW.getTime() });
}

/**
 * Renders a card in its list, inside a router for its link.
 *
 * @param props Props of the card.
 * @returns The render result, with the router.
 */
function renderCard(props: DraftCardProps) {
  return renderWithRouter({
    ui: (
      <ul>
        <DraftCard now={NOW} {...props} />
      </ul>
    ),
  });
}

describe('DraftCard', () => {
  it('renders nothing without a draft', () => {
    const { container } = render(<DraftCard />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows a thread of the mockup, with its planned date and its actions', async () => {
    const draft = mockPost(0);
    const { container } = await renderCard({ draft, timeZone: 'Europe/Paris' });
    const card = screen.getByRole('listitem');

    expect(
      within(card).getByRole('heading', { level: 2, name: 'Fil\u00a0: 5 étapes du verre soufflé' }),
    ).toBeInTheDocument();
    expect(within(card).getByText('Fil de 3 messages')).toBeInTheDocument();
    expect(within(card).getByText(/^Comment naît une suspension/)).toBeInTheDocument();
    expect(within(card).getByText('X', { ignore: HIDDEN_BADGES })).toBeInTheDocument();
    expect(within(card).getByText('Modifié il y a 2 h par Camille Roux')).toBeInTheDocument();
    expect(within(card).getByText('Date prévue')).toBeInTheDocument();
    expect(within(card).getByText('Mardi 8 décembre, 09 h 00')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'Reprendre' })).toHaveAttribute(
      'href',
      `/publier/${draft.id}`,
    );
    expect(within(card).getByRole('button', { name: 'Supprimer' })).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('follows the time zone of the user for the planned date', async () => {
    await renderCard({ draft: mockPost(0), timeZone: 'Indian/Comoro' });

    expect(screen.getByText('Mardi 8 décembre, 11 h 00')).toBeInTheDocument();
  });

  it('follows Paris without a time zone', async () => {
    await renderCard({ draft: mockPost(1) });

    expect(screen.getByText('Jeudi 17 décembre, 17 h 30')).toBeInTheDocument();
  });

  it('shows a single post without date, with no thread badge', async () => {
    await renderCard({ draft: mockPost(2) });

    expect(screen.getByText('Sans date')).toBeInTheDocument();
    expect(screen.queryByText(/^Fil de/)).toBeNull();
    expect(screen.getByText('LinkedIn')).toBeInTheDocument();
    expect(screen.getByText('Modifié il y a 3 jours par Camille Roux')).toBeInTheDocument();
  });

  it('tells a post that a review sent back, beside its title', async () => {
    await renderCard({ draft: { ...mockPost(2), status: 'changes_requested' } });

    const pill = screen.getByText('Modifications demandées');
    expect(pill.closest('div')?.querySelector('h2')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Reprendre' })).toBeInTheDocument();
  });

  it('tells no status for a plain draft', async () => {
    await renderCard({ draft: mockPost(2) });

    expect(screen.queryByText('Modifications demandées')).toBeNull();
    expect(screen.queryByText('Brouillon')).toBeNull();
  });

  it('names every network of the post', async () => {
    await renderCard({ draft: mockPost(1) });

    expect(screen.getByText(/YouTube/)).toHaveTextContent(/^(YouTube, TikTok|TikTok, YouTube)$/);
  });

  it('asks to delete the draft', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    const draft = mockPost(1);
    await renderCard({ draft, onDelete });

    await user.click(screen.getByRole('button', { name: 'Supprimer' }));

    expect(onDelete).toHaveBeenCalledExactlyOnceWith(draft);
  });

  it('keeps working without a delete callback', async () => {
    const user = userEvent.setup();
    await renderCard({ draft: mockPost(1) });

    await user.click(screen.getByRole('button', { name: 'Supprimer' }));

    expect(screen.getByRole('listitem')).toBeInTheDocument();
  });

  it('leaves out the actions for a user who cannot change it', async () => {
    await renderCard({ draft: mockPost(0), canEdit: false });

    expect(screen.queryByRole('link', { name: 'Reprendre' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Supprimer' })).toBeNull();
    expect(screen.getByText('Mardi 8 décembre, 09 h 00')).toBeInTheDocument();
  });

  it('copes with a draft without title, text, author, network or valid dates', async () => {
    const draft: PostResponse = {
      ...mockPost(0),
      title: '   ',
      body: '',
      thread: [],
      targets: [],
      author: null,
      scheduled_at: 'demain',
      updated_at: 'hier',
    };
    await renderCard({ draft });
    const card = screen.getByRole('listitem');

    expect(within(card).getByRole('heading', { name: 'Sans titre' })).toBeInTheDocument();
    expect(within(card).getByText('Sans date')).toBeInTheDocument();
    expect(within(card).queryByText(/^Modifié/)).toBeNull();
    expect(within(card).queryByText(/undefined|NaN|Invalid/)).toBeNull();
  });

  it('names the author « un ancien membre » once they deleted their account', async () => {
    await renderCard({ draft: { ...mockPost(0), author: null } });

    expect(screen.getByText('Modifié il y a 2 h par un ancien membre')).toBeInTheDocument();
  });
});
