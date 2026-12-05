import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { getSectionByHeading } from '../../../../test/sections';
import type { DashboardPost } from '../../types';
import { TodayCard } from './TodayCard';

/** Posts of « Aujourd’hui » in the Dashboard mockup. */
const POSTS: DashboardPost[] = [
  {
    id: 'portrait',
    date: '2026-12-03',
    time: '12:00',
    title: 'Portrait de verrier',
    status: 'scheduled',
    networks: ['linkedin'],
  },
  {
    id: 'live',
    date: '2026-12-03',
    time: '18:00',
    title: 'Soufflage en direct',
    status: 'scheduled',
    networks: ['tiktok', 'x'],
  },
];

describe('TodayCard', () => {
  it('lists the posts of the day with their time, networks and state, to change them', async () => {
    const { container } = await renderWithRouter({ ui: <TodayCard posts={POSTS} canEdit /> });

    const card = getSectionByHeading({ name: 'Aujourd’hui' });
    expect(within(card).getByText('2 publications programmées')).toBeInTheDocument();
    const items = within(card).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      '12:00Portrait de verrierLinkedIn · ProgramméeModifier',
      '18:00Soufflage en directTikTok, X · ProgramméeModifier',
    ]);
    expect(
      within(card)
        .getAllByRole('link', { name: 'Modifier' })
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/publier/portrait', '/publier/live']);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('gives no "Modifier" to a user who may not change posts', async () => {
    await renderWithRouter({ ui: <TodayCard posts={POSTS} /> });

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByRole('link', { name: 'Modifier' })).toBeNull();
  });

  it('says that nothing goes out today, without a list', async () => {
    await renderWithRouter({ ui: <TodayCard /> });

    expect(screen.getByText('Aucune publication programmée')).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
  });
});
