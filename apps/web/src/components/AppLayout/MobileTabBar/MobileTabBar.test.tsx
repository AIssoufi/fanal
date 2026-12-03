import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithRouter } from '../../../test/router';
import { MobileTabBar } from './MobileTabBar';

describe('MobileTabBar', () => {
  it('puts the composer link between two tabs on each side', async () => {
    await renderWithRouter({ ui: <MobileTabBar /> });

    const tabBar = screen.getByRole('navigation', { name: 'Navigation principale' });
    expect(
      within(tabBar)
        .getAllByRole('link')
        .map((link) => link.getAttribute('aria-label') ?? link.textContent),
    ).toEqual(['Accueil', 'Calendrier', 'Nouvelle publication', 'Stats', 'Menu']);
    expect(within(tabBar).getByRole('link', { name: 'Menu' })).toHaveAttribute('href', '/menu');
  });

  it('marks the current tab', async () => {
    await renderWithRouter({ ui: <MobileTabBar />, path: '/statistiques' });

    expect(screen.getAllByRole('link', { current: 'page' })).toEqual([
      screen.getByRole('link', { name: 'Stats' }),
    ]);
  });

  it('marks the home tab on the home page only', async () => {
    await renderWithRouter({ ui: <MobileTabBar />, path: '/menu' });

    expect(screen.getByRole('link', { name: 'Accueil' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Menu' })).toHaveAttribute('aria-current', 'page');
  });
});
