import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { PostResponse } from '../../../../api/types';
import { MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { toMockPost } from '../../../../mocks/posts/utils';
import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { SentDialog, type SentDialogProps } from './SentDialog';

/**
 * Gives the draft "Bonne année 2027" of the mocks, once scheduled on 10 December at 09 h 30.
 *
 * @returns The post, as the API answers it.
 */
function scheduledPost(): PostResponse {
  const seed = MOCK_POST_SEEDS[3];
  if (!seed) {
    throw new Error('No seed.');
  }
  return {
    ...toMockPost({ seed, now: Date.now() }),
    status: 'scheduled',
    scheduled_at: '2026-12-10T08:30:00Z',
  };
}

/**
 * Renders the dialog inside a router, so that its links work.
 *
 * @param props Props of the dialog.
 * @returns The render result, with the router.
 */
function renderDialog(props: SentDialogProps = {}) {
  return renderWithRouter({ ui: <SentDialog {...props} />, path: '/publier' });
}

describe('SentDialog', () => {
  it('renders closed without props', async () => {
    await renderDialog();

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the scheduled post of the Scheduled mockup', async () => {
    await renderDialog({ post: scheduledPost(), mode: 'schedule', timeZone: 'Europe/Paris' });

    const dialog = screen.getByRole('dialog', { name: 'Publication programmée' });
    expect(dialog).toHaveAccessibleDescription(
      'Tout est prêt. Fanal publiera automatiquement à l’heure prévue, même si votre ordinateur est éteint.',
    );
    expect(within(dialog).getByText('Jeudi 10 décembre à 09 h 30')).toBeInTheDocument();
    expect(within(dialog).getByText('Programmée')).toBeInTheDocument();
    expect(
      within(dialog)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['fFacebook', 'inLinkedIn', 'TTTikTok', 'XX']);
    expect(within(dialog).getByText(scheduledPost().body)).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'Une notification vous prévient si un réseau refuse la publication.',
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Voir dans le calendrier' })).toHaveAttribute(
      'href',
      '/calendrier',
    );
    expect(within(dialog).getByRole('link', { name: 'Nouvelle publication' })).toHaveAttribute(
      'href',
      '/publier',
    );
    expect(await findAxeViolations(dialog)).toEqual([]);
  });

  it('shows each account of the published post, "En ligne"', async () => {
    const post = scheduledPost();
    await renderDialog({ post, mode: 'now' });

    const dialog = screen.getByRole('dialog', { name: 'Publication envoyée' });
    expect(dialog).toHaveAccessibleDescription(
      'Elle est en ligne sur vos comptes. Les premières statistiques arrivent dans l’heure.',
    );
    const rows = within(dialog).getAllByRole('listitem');
    expect(rows).toHaveLength(post.targets.length);
    expect(rows[0]).toHaveTextContent('Facebook · Maison Lumen');
    expect(rows[0]).toHaveTextContent('En ligne');
    expect(within(dialog).getByRole('link', { name: 'Voir les statistiques' })).toHaveAttribute(
      'href',
      '/statistiques',
    );
    expect(await findAxeViolations(dialog)).toEqual([]);
  });

  it('leaves out the date of a post without one', async () => {
    await renderDialog({ post: { ...scheduledPost(), scheduled_at: null } });

    expect(screen.queryByText(/ à \d{2} h \d{2}$/u)).toBeNull();
    expect(screen.getByText('Programmée')).toBeInTheDocument();
  });

  it('closes when the user leaves through a link', async () => {
    const onClose = vi.fn();
    const { router } = await renderDialog({ post: scheduledPost(), onClose });

    await userEvent.click(screen.getByRole('link', { name: 'Voir dans le calendrier' }));

    expect(onClose).toHaveBeenCalled();
    expect(router.state.location.pathname).toBe('/calendrier');
  });
});
