import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MOCK_TOP_POSTS } from '../../../../mocks/stats/constants';
import { findAxeViolations } from '../../../../test/axe';
import { TopPosts } from './TopPosts';

describe('TopPosts', () => {
  it('ranks the posts with their network, day and interactions', async () => {
    const { container } = render(<TopPosts posts={MOCK_TOP_POSTS} timeZone="Europe/Paris" />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'Publications les plus engageantes' }),
    ).toBeInTheDocument();
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      '1Coulisses de l’atelierLinkedIn · 1er déc.412 interactions',
      '2Soufflage d’une suspensionTikTok · 24 nov.388 interactions',
      '3Ouverture du samediFacebook · 28 nov.254 interactions',
    ]);
    const rankClasses = items.map((item) => item.firstElementChild?.className);
    expect(rankClasses[1]).toBe(rankClasses[2]);
    expect(rankClasses[0]).not.toBe(rankClasses[1]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('names a post without title by its text', () => {
    const [first] = MOCK_TOP_POSTS;
    if (!first) {
      throw new Error('The mocks have no top post.');
    }
    render(<TopPosts posts={[{ ...first, title: null, body: 'Une journée à l’atelier.' }]} />);

    expect(screen.getByText('Une journée à l’atelier.')).toBeInTheDocument();
  });

  it('says so without posts', () => {
    render(<TopPosts />);

    expect(screen.getByText('Aucune publication sur la période.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
  });
});
