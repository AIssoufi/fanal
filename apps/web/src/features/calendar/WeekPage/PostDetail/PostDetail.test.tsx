import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import type { CalendarEntry } from '../../types';
import { PostDetail, type PostDetailProps } from './PostDetail';

/** « Portrait de verrier », scheduled on 3 December at noon on LinkedIn. */
const PORTRAIT: CalendarEntry = {
  id: '3f0a1b2c-0008-4d5e-9f60-718293a4b5c6',
  date: '2026-12-03',
  time: '12:00',
  title: 'Portrait de verrier',
  status: 'scheduled',
  networks: ['linkedin', 'x'],
};

/**
 * Renders the detail inside a router, so that its link works.
 *
 * @param props Props of the detail.
 * @returns The render result.
 */
function renderDetail(props: PostDetailProps = {}) {
  return renderWithRouter({ ui: <PostDetail {...props} />, path: '/calendrier' });
}

describe('PostDetail', () => {
  it('tells a week without a post', async () => {
    await renderDetail();

    expect(screen.getByText('Aucune publication cette semaine.')).toBeInTheDocument();
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('waits, busy, while the posts of the week load', async () => {
    const { container } = await renderDetail({ isUpdating: true });

    expect(screen.queryByText('Aucune publication cette semaine.')).toBeNull();
    expect(container.querySelector('aside')).toHaveAttribute('aria-busy', 'true');
  });

  it('details the post of the CalendarWeek mockup', async () => {
    const { container } = await renderDetail({
      entry: PORTRAIT,
      author: 'Camille Roux',
      text: 'Rencontre avec Paul.\nIl nous parle de son métier.',
      canEdit: true,
    });

    const detail = screen.getByRole('complementary', { name: 'Portrait de verrier' });
    expect(within(detail).getByText('Programmée')).toBeInTheDocument();
    expect(within(detail).getByText('Par Camille Roux')).toBeInTheDocument();
    expect(within(detail).getByText('Jeudi 3 décembre à 12 h 00')).toBeInTheDocument();
    expect(
      within(detail)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['inLinkedIn', 'XX']);
    expect(within(detail).getByText(/^Rencontre avec Paul\./u)).toHaveTextContent(
      'Rencontre avec Paul. Il nous parle de son métier.',
    );
    expect(within(detail).getByRole('link', { name: 'Modifier' })).toHaveAttribute(
      'href',
      '/publier/3f0a1b2c-0008-4d5e-9f60-718293a4b5c6',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('leaves out « Modifier », the missing author, text and networks', async () => {
    await renderDetail({ entry: { ...PORTRAIT, networks: [] }, author: ' ', text: '  ' });

    const detail = screen.getByRole('complementary', { name: 'Portrait de verrier' });
    expect(within(detail).queryByRole('link')).toBeNull();
    expect(within(detail).queryByRole('list')).toBeNull();
    expect(within(detail).queryByText(/^Par/u)).toBeNull();
    expect(detail.querySelectorAll('p')).toHaveLength(1);
  });
});
