import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { setNetwork } from '../../test/network';
import { renderWithRouter } from '../../test/router';
import { AppLayout } from './AppLayout';
import * as styles from './AppLayout.css';

describe('AppLayout', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the three navigations and the main landmark without any prop', async () => {
    await renderWithRouter({ ui: <AppLayout /> });

    const navigations = screen.getAllByRole('navigation', { name: 'Navigation principale' });
    expect(navigations).toHaveLength(3);
    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('places each navigation in the slot that shows it on its screens', async () => {
    await renderWithRouter({ ui: <AppLayout session={{ userName: 'Camille Roux' }} /> });

    const [sidebar, rail, tabBar] = screen.getAllByRole('navigation');
    expect(sidebar?.parentElement).toHaveClass(styles.sidebarSlot);
    expect(rail?.parentElement).toHaveClass(styles.railSlot);
    expect(tabBar?.parentElement).toHaveClass(styles.tabBarSlot);
  });

  it('reports a lost network above the page', async () => {
    await renderWithRouter({ ui: <AppLayout /> });

    setNetwork(false);

    expect(within(screen.getByRole('main')).getByRole('status')).toHaveTextContent(
      'Connexion perdue.',
    );
  });

  it('passes the session to the sidebar and the rail', async () => {
    await renderWithRouter({ ui: <AppLayout session={{ userName: 'Camille Roux' }} /> });

    // The card of the sidebar shows the name first, the rail only the initials.
    expect(screen.getByRole('link', { name: 'Camille Roux, Mon profil' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mon profil, Camille Roux' })).toBeInTheDocument();
  });
});
