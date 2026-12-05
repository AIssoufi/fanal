import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DEMO_SESSION_SUMMARY } from '../../../test/session';
import { renderWithRouter } from '../../../test/router';
import { Sidebar } from './Sidebar';

describe('Sidebar', () => {
  it('renders the logo, the composer link and the entries without any prop', async () => {
    await renderWithRouter({ ui: <Sidebar /> });

    const sidebar = screen.getByRole('navigation', { name: 'Navigation principale' });
    expect(within(sidebar).getByText('Fanal')).toBeInTheDocument();
    expect(within(sidebar).getByRole('link', { name: 'Nouvelle publication' })).toHaveAttribute(
      'href',
      '/publier',
    );
    expect(
      within(sidebar)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      'Tableau de bord',
      'Publications',
      'Calendrier',
      'Brouillons',
      'Comptes',
      'Statistiques',
    ]);
    expect(within(sidebar).queryByRole('link', { name: /Mon profil/ })).toBeNull();
  });

  it('shows the counts of the drafts and of the accounts', async () => {
    await renderWithRouter({ ui: <Sidebar session={DEMO_SESSION_SUMMARY} /> });

    expect(screen.getByRole('link', { name: 'Brouillons 4' })).toHaveAttribute(
      'href',
      '/brouillons',
    );
    expect(screen.getByRole('link', { name: 'Comptes 5' })).toHaveAttribute('href', '/comptes');
  });

  it('leads an admin to the posts to review, with their count', async () => {
    await renderWithRouter({
      ui: (
        <Sidebar
          session={{ ...DEMO_SESSION_SUMMARY, canReviewPosts: true, pendingReviewCount: 2 }}
        />
      ),
    });

    expect(screen.getByRole('link', { name: 'Publications à valider 2' })).toHaveAttribute(
      'href',
      '/validation',
    );
    expect(screen.getAllByRole('listitem')[4]).toHaveTextContent(/^Publications à valider/u);
  });

  it('leaves the posts to review out for any other member', async () => {
    await renderWithRouter({
      ui: <Sidebar session={{ ...DEMO_SESSION_SUMMARY, pendingReviewCount: 2 }} />,
    });

    expect(screen.queryByRole('link', { name: /Publications à valider/u })).toBeNull();
  });

  it('leaves out a count that is not a count', async () => {
    await renderWithRouter({ ui: <Sidebar session={{ draftCount: -2 }} /> });

    expect(screen.getByRole('link', { name: 'Brouillons' })).toBeInTheDocument();
  });

  it('marks only the dashboard as current on the home page', async () => {
    await renderWithRouter({ ui: <Sidebar />, path: '/' });

    expect(screen.getAllByRole('link', { current: 'page' })).toEqual([
      screen.getByRole('link', { name: 'Tableau de bord' }),
    ]);
  });

  it('keeps an entry current on the pages under it', async () => {
    await renderWithRouter({ ui: <Sidebar />, path: '/publier/7f3a' });

    expect(screen.getByRole('link', { name: 'Publications' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Tableau de bord' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('ends with the workspace card', async () => {
    await renderWithRouter({ ui: <Sidebar session={DEMO_SESSION_SUMMARY} /> });

    expect(screen.getByRole('link', { name: 'Camille Roux, Mon profil' })).toHaveAttribute(
      'href',
      '/profil',
    );
  });

  it('gives the workspace card the way to sign out', async () => {
    const user = userEvent.setup();
    const onLogOut = vi.fn();
    await renderWithRouter({
      ui: <Sidebar session={DEMO_SESSION_SUMMARY} onLogOut={onLogOut} isLoggingOut={false} />,
    });

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    expect(onLogOut).toHaveBeenCalledTimes(1);
  });

  it('disables the sign-out while it is on its way', async () => {
    await renderWithRouter({
      ui: <Sidebar session={DEMO_SESSION_SUMMARY} onLogOut={vi.fn()} isLoggingOut />,
    });

    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeDisabled();
  });
});
