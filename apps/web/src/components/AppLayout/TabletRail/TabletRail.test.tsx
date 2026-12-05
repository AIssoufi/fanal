import { screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { DEMO_SESSION_SUMMARY } from '../../../test/session';
import { renderWithRouter } from '../../../test/router';
import { TabletRail } from './TabletRail';

describe('TabletRail', () => {
  it('renders the composer link and the entries without any prop', async () => {
    await renderWithRouter({ ui: <TabletRail /> });

    const rail = screen.getByRole('navigation', { name: 'Navigation principale' });
    expect(
      within(rail)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/publier', '/', '/calendrier', '/brouillons', '/statistiques', '/comptes']);
    expect(within(rail).getByRole('link', { name: 'Nouvelle publication' })).toBeInTheDocument();
    expect(within(rail).queryByRole('link', { name: /Mon profil/ })).toBeNull();
  });

  it('names each entry by its label', async () => {
    await renderWithRouter({ ui: <TabletRail /> });

    for (const label of ['Accueil', 'Calendrier', 'Brouillons', 'Stats', 'Comptes']) {
      expect(screen.getByRole('link', { name: label })).toBeInTheDocument();
    }
  });

  it('marks the current page', async () => {
    await renderWithRouter({ ui: <TabletRail />, path: '/calendrier' });

    expect(screen.getAllByRole('link', { current: 'page' })).toEqual([
      screen.getByRole('link', { name: 'Calendrier' }),
    ]);
  });

  it('leads an admin to the posts to review, after the drafts', async () => {
    await renderWithRouter({
      ui: <TabletRail session={{ ...DEMO_SESSION_SUMMARY, canReviewPosts: true }} />,
      path: '/validation',
    });

    const rail = screen.getByRole('navigation', { name: 'Navigation principale' });
    expect(
      within(rail)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      '',
      'Accueil',
      'Calendrier',
      'Brouillons',
      'À valider',
      'Stats',
      'Comptes',
      'CRMon profil, Camille Roux',
    ]);
    expect(within(rail).getByRole('link', { current: 'page' })).toHaveAttribute(
      'href',
      '/validation',
    );
  });

  it('leaves the posts to review out for any other user', async () => {
    await renderWithRouter({
      ui: <TabletRail session={{ ...DEMO_SESSION_SUMMARY, canReviewPosts: false }} />,
    });

    expect(screen.queryByRole('link', { name: 'À valider' })).toBeNull();
  });

  it('leads to the profile through the initials of the user', async () => {
    await renderWithRouter({ ui: <TabletRail session={DEMO_SESSION_SUMMARY} /> });

    const profile = screen.getByRole('link', { name: 'Mon profil, Camille Roux' });
    expect(profile).toHaveAttribute('href', '/profil');
    expect(profile.textContent).toBe('CRMon profil, Camille Roux');
    // An aria-label would hide the initials that the link shows (WCAG 2.5.3).
    expect(profile).not.toHaveAttribute('aria-label');
  });

  it('can be gone through with the keyboard', async () => {
    const user = userEvent.setup();
    await renderWithRouter({ ui: <TabletRail session={DEMO_SESSION_SUMMARY} /> });

    await user.tab();
    expect(screen.getByRole('link', { name: 'Nouvelle publication' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Accueil' })).toHaveFocus();
  });
});
