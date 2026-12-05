import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { desktopOnly } from '../../../../styles/visibility.css';
import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { getSectionByHeading } from '../../../../test/sections';
import type { DashboardPost } from '../../types';
import { WeekCard } from './WeekCard';

/** Posts of « Cette semaine » in the Dashboard mockup. */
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
    id: 'weekend',
    date: '2026-12-05',
    time: '10:00',
    title: 'Ouverture du week-end',
    status: 'scheduled',
    networks: ['facebook', 'x'],
  },
  {
    id: 'thread',
    date: '2026-12-08',
    time: '09:00',
    title: 'Fil : 5 étapes du verre soufflé',
    status: 'draft',
    networks: ['x'],
  },
  {
    id: 'review',
    date: '2026-12-09',
    time: '08:30',
    title: 'Nouvelles suspensions',
    status: 'pending_review',
    networks: [],
  },
];

describe('WeekCard', () => {
  it('lists the posts of the week with their day, time, networks and state', async () => {
    const { container } = await renderWithRouter({ ui: <WeekCard posts={POSTS} /> });

    const card = getSectionByHeading({ name: 'Cette semaine' });
    expect(within(card).getByRole('link', { name: 'Tout le calendrier' })).toHaveAttribute(
      'href',
      '/calendrier',
    );
    expect(
      within(card)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      'jeu.3Portrait de verrier12 h 00 · LinkedInProgrammée',
      'sam.5Ouverture du week-end10 h 00 · Facebook, XProgrammée',
      'mar.8Fil : 5 étapes du verre soufflé09 h 00 · XBrouillon',
      'mer.9Nouvelles suspensions08 h 30À valider',
    ]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('says that the week has no post, and keeps the link to the calendar', async () => {
    await renderWithRouter({ ui: <WeekCard /> });

    expect(screen.getByText('Aucune publication cette semaine.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByRole('link', { name: 'Tout le calendrier' })).toBeInTheDocument();
  });
  it('leaves « Tout le calendrier » to a desktop, and takes the class it is given', async () => {
    await renderWithRouter({ ui: <WeekCard posts={POSTS} className="week" /> });

    const card = getSectionByHeading({ name: 'Cette semaine' });
    expect(card).toHaveClass('week');
    expect(within(card).getByRole('link', { name: 'Tout le calendrier' })).toHaveClass(desktopOnly);
  });
});
