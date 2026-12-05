import { Icon } from '@fanal/ui';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { getPost } from '../../../../api/posts';
import type { PostResponse } from '../../../../api/types';
import { MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { toMockPost } from '../../../../mocks/posts/utils';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { openTestSession } from '../../../../test/session';
import { SentDialog, type SentDialogProps } from './SentDialog';
import * as styles from './SentDialog.css';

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

/** Id of the post "Ouverture du week-end" of the mocks, scheduled on 5 December at 10 h 00. */
const SCHEDULED_ID = MOCK_POST_SEEDS.find(({ status }) => status === 'scheduled')?.id ?? '';

/**
 * Signs in on Friday 4 December 2026, the day before it goes out, and reads the scheduled post of
 * the mocks, which the API may take back to the drafts.
 *
 * @returns The post, as the API answers it.
 */
async function readScheduledPost(): Promise<PostResponse> {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-04T09:00:00Z') });
  openTestSession();
  return getPost(SCHEDULED_ID);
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
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders closed without props', async () => {
    await renderDialog();

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('takes the class that fills the screen of a phone', async () => {
    await renderDialog({ post: scheduledPost(), mode: 'schedule' });

    expect(screen.getByRole('dialog', { name: 'Publication programmée' })).toHaveClass(
      styles.dialog,
    );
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
    expect(rows.at(-1)).toHaveTextContent('X · @maisonlumen');
    expect(within(dialog).getByRole('link', { name: 'Voir les statistiques' })).toHaveAttribute(
      'href',
      '/statistiques',
    );
    expect(await findAxeViolations(dialog)).toEqual([]);
  });

  it('shows a post submitted to the admins, « À valider », without cancelling it', async () => {
    const post: PostResponse = { ...scheduledPost(), status: 'pending_review' };
    await renderDialog({ post, mode: 'submit', timeZone: 'Europe/Paris' });

    const dialog = screen.getByRole('dialog', { name: 'Publication soumise' });
    expect(within(dialog).getByText('Jeudi 10 décembre à 09 h 30')).toBeInTheDocument();
    expect(within(dialog).getByText('À valider')).toBeInTheDocument();
    expect(
      within(dialog).getByText('Vous recevrez un e-mail dès sa décision.'),
    ).toBeInTheDocument();
    expect(within(dialog).queryByText('Programmée')).toBeNull();
    expect(within(dialog).queryByRole('button', { name: 'Annuler la programmation' })).toBeNull();
    expect(
      within(dialog)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Voir dans le calendrier', 'Nouvelle publication']);
    expect(await findAxeViolations(dialog)).toEqual([]);
  });

  it.each([
    ['submit', 'clock'],
    ['schedule', 'clock'],
    ['now', 'check'],
  ] as const)('draws the mark of a post sent by "%s" with the %s icon', async (mode, icon) => {
    const post: PostResponse = { ...scheduledPost(), status: 'pending_review' };
    const { container: expected } = render(<Icon name={icon} />);
    const markup = expected.innerHTML;
    expected.remove();
    await renderDialog({ post, mode });

    const dialog = screen.getByRole('dialog');
    expect(dialog.querySelector('svg')?.outerHTML).toBe(markup);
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

  it('offers "Annuler la programmation" for a scheduled post only', async () => {
    const { unmount } = await renderDialog({ post: scheduledPost(), mode: 'schedule' });
    expect(screen.getByRole('button', { name: 'Annuler la programmation' })).toBeInTheDocument();
    unmount();

    await renderDialog({ post: scheduledPost(), mode: 'now' });

    expect(screen.queryByRole('button', { name: 'Annuler la programmation' })).toBeNull();
  });

  it('takes the post back to the drafts, then schedules it again', async () => {
    const post = await readScheduledPost();
    await renderDialog({ post, mode: 'schedule', timeZone: 'Europe/Paris' });

    await userEvent.click(screen.getByRole('button', { name: 'Annuler la programmation' }));

    const dialog = await screen.findByRole('dialog', { name: 'Remise en brouillon' });
    expect(dialog).toHaveAccessibleDescription(
      'La programmation est annulée. Votre texte est gardé dans les brouillons, rien n’a été publié.',
    );
    expect(within(dialog).getByText('Samedi 5 décembre à 10 h 00')).toBeInTheDocument();
    expect(within(dialog).getByText('Brouillon')).toBeInTheDocument();
    expect(
      within(dialog).queryByText(
        'Une notification vous prévient si un réseau refuse la publication.',
      ),
    ).toBeNull();
    expect(within(dialog).getByRole('link', { name: 'Voir les brouillons' })).toHaveAttribute(
      'href',
      '/brouillons',
    );
    expect(within(dialog).getByRole('button', { name: 'Reprogrammer' })).toHaveFocus();
    await expect(getPost(SCHEDULED_ID)).resolves.toMatchObject({ status: 'draft' });
    expect(await findAxeViolations(dialog)).toEqual([]);

    await userEvent.click(within(dialog).getByRole('button', { name: 'Reprogrammer' }));

    expect(
      await screen.findByRole('dialog', { name: 'Publication programmée' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Programmée')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Annuler la programmation' })).toHaveFocus();
    await expect(getPost(SCHEDULED_ID)).resolves.toMatchObject({ status: 'scheduled' });
  });

  it('tells in the dialog why the post could not go back to the drafts', async () => {
    server.use(
      http.post(apiUrl('/posts/{post_id}/unschedule'), () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    );
    const post = await readScheduledPost();
    await renderDialog({ post, mode: 'schedule' });

    await userEvent.click(screen.getByRole('button', { name: 'Annuler la programmation' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible d’annuler la programmation. Réessayez dans un instant.',
    );
    expect(screen.getByRole('dialog', { name: 'Publication programmée' })).toBeInTheDocument();
  });

  it('leaves the published post as it is, from the link "Voir les brouillons"', async () => {
    const onClose = vi.fn();
    const post = await readScheduledPost();
    const { router } = await renderDialog({ post, mode: 'schedule', onClose });

    await userEvent.click(screen.getByRole('button', { name: 'Annuler la programmation' }));
    await userEvent.click(await screen.findByRole('link', { name: 'Voir les brouillons' }));

    expect(onClose).toHaveBeenCalled();
    expect(router.state.location.pathname).toBe('/brouillons');
  });
});
