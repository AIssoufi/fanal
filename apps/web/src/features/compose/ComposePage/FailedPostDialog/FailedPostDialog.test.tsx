import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { getPost } from '../../../../api/posts';
import type { PostResponse } from '../../../../api/types';
import { MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { openTestSession } from '../../../../test/session';
import { FailedPostDialog, type FailedPostDialogProps } from './FailedPostDialog';

/** Id of the post "Ouverture du week-end" of the mocks that failed on X. */
const FAILED_ID = MOCK_POST_SEEDS.find(({ status }) => status === 'failed')?.id ?? '';

/**
 * Signs in and reads the failed post of the mocks.
 *
 * @returns The post, as the API answers it.
 */
async function readFailedPost(): Promise<PostResponse> {
  openTestSession();
  return getPost(FAILED_ID);
}

/**
 * Renders the dialog inside a router, so that its links work.
 *
 * @param props Props of the dialog.
 * @returns The render result, with the router.
 */
function renderDialog(props: FailedPostDialogProps = {}) {
  return renderWithRouter({ ui: <FailedPostDialog {...props} />, path: '/publier' });
}

/**
 * Gives the rows of the accounts of the dialog.
 *
 * @returns The rows, in their order.
 */
function rows(): HTMLElement[] {
  return within(screen.getByRole('dialog')).getAllByRole('listitem');
}

describe('FailedPostDialog', () => {
  it('renders closed without props', async () => {
    await renderDialog();

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the failed post of the PublishFailed mockup', async () => {
    const post = await readFailedPost();
    await renderDialog({ post, timeZone: 'Europe/Paris' });

    const dialog = screen.getByRole('dialog', {
      name: 'La publication n’est pas partie sur X',
    });
    expect(dialog).toHaveAccessibleDescription(
      '«\u00a0Ouverture du week-end\u00a0» · samedi 5 décembre à 10 h 00',
    );
    expect(within(dialog).getByText('Échec sur 1 réseau')).toBeInTheDocument();
    const [facebook, x] = rows();
    expect(facebook).toHaveTextContent('Facebook · Maison Lumen');
    expect(facebook).toHaveTextContent('Publiée à 10 h 00');
    expect(facebook).toHaveTextContent('En ligne');
    expect(x).toHaveTextContent('X · @maisonlumen');
    expect(x).toHaveTextContent('5 tentatives, la dernière à 10 h 21');
    expect(x).toHaveTextContent('Échec');
    expect(x).toHaveTextContent(
      'Réponse de XX a refusé la publication : ce texte est identique à un post récent du compte. Modifiez quelques mots avant de republier.',
    );
    expect(
      within(dialog).getByText(
        'Fanal a fait 5 tentatives entre 10 h 00 et 10 h 21, puis s’est arrêté pour éviter un envoi en double.',
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Réessayer tel quel' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Modifier pour X' })).toBeInTheDocument();
    expect(await findAxeViolations(dialog)).toEqual([]);
  });

  it('shows everything online once sent again', async () => {
    const post = await readFailedPost();
    await renderDialog({ post });

    await userEvent.click(screen.getByRole('button', { name: 'Réessayer tel quel' }));

    const dialog = await screen.findByRole('dialog', { name: 'Tout est en ligne' });
    expect(within(dialog).getByText('Publiée partout')).toBeInTheDocument();
    const [facebook, x] = rows();
    expect(facebook).toHaveTextContent('Publiée à 10 h 00');
    expect(x).toHaveTextContent('Publiée à l’instant');
    expect(x).toHaveTextContent('En ligne');
    expect(x).not.toHaveTextContent('Réponse de X');
    expect(within(dialog).queryByText(/^Fanal a fait/u)).toBeNull();
    expect(within(dialog).getByRole('link', { name: 'Retour au tableau de bord' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(within(dialog).queryByRole('button', { name: 'Réessayer tel quel' })).toBeNull();
    expect(await findAxeViolations(dialog)).toEqual([]);
  });

  it('tells that the post is sent again until the queue settles it', async () => {
    const post = await readFailedPost();
    const scheduled = {
      ...post,
      status: 'scheduled' as const,
      targets: post.targets.map((target) =>
        target.status === 'failed'
          ? {
              ...target,
              status: 'pending' as const,
              attempts: 0,
              first_attempt_at: null,
              last_attempt_at: null,
            }
          : target,
      ),
    };
    server.use(
      http.post(apiUrl('/posts/{post_id}/retry'), () => HttpResponse.json(scheduled)),
      http.get(apiUrl('/posts/{post_id}'), () => HttpResponse.json(scheduled)),
    );
    await renderDialog({ post });

    await userEvent.click(screen.getByRole('button', { name: 'Réessayer tel quel' }));

    const dialog = await screen.findByRole('dialog', {
      name: 'La publication n’est pas partie sur X',
    });
    await waitFor(() => {
      // The badge above the title, and the line under the account of X.
      expect(within(dialog).getAllByText('Nouvel essai en cours')).toHaveLength(2);
    });
    const [, x] = rows();
    expect(x).toHaveTextContent('Nouvel essai en cours');
    expect(x).not.toHaveTextContent('Échec');
    expect(
      within(dialog).getByRole('link', { name: 'Retour au tableau de bord' }),
    ).toBeInTheDocument();
  });

  it('takes the post back to the drafts to change it', async () => {
    const onEdited = vi.fn();
    const post = await readFailedPost();
    await renderDialog({ post, onEdited });

    await userEvent.click(screen.getByRole('button', { name: 'Modifier pour X' }));

    await vi.waitFor(() => {
      expect(onEdited).toHaveBeenCalledOnce();
    });
    await expect(getPost(FAILED_ID)).resolves.toMatchObject({ status: 'draft' });
  });

  it('tells in the dialog why the post could not be sent again', async () => {
    server.use(
      http.post(apiUrl('/posts/{post_id}/retry'), () => HttpResponse.json({}, { status: 503 })),
    );
    const post = await readFailedPost();
    await renderDialog({ post });

    await userEvent.click(screen.getByRole('button', { name: 'Réessayer tel quel' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de relancer la publication. Réessayez dans un instant.',
    );
  });

  it('names every network that refused the post, and leaves out what it does not know', async () => {
    const post = await readFailedPost();
    const [facebook, x] = post.targets;
    if (!facebook || !x) {
      throw new Error('No targets.');
    }
    const bothFailed: PostResponse = {
      ...post,
      title: null,
      scheduled_at: null,
      targets: [
        { ...facebook, status: 'failed', published_at: null, network_answer: null, attempts: 0 },
        x,
      ],
    };
    await renderDialog({ post: bothFailed });

    const dialog = screen.getByRole('dialog', {
      name: 'La publication n’est pas partie sur Facebook et X',
    });
    expect(dialog).toHaveAccessibleDescription(
      '«\u00a0L’atelier est ouvert ce samedi de 10 h à 18 h…\u00a0»',
    );
    expect(within(dialog).getByText('Échec sur 2 réseaux')).toBeInTheDocument();
    expect(rows()[0]).not.toHaveTextContent('Réponse de');
    expect(
      within(dialog).getByRole('button', { name: 'Modifier pour Facebook et X' }),
    ).toBeInTheDocument();
  });

  it('closes with its close button', async () => {
    const onClose = vi.fn();
    const post = await readFailedPost();
    await renderDialog({ post, onClose });

    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));

    expect(onClose).toHaveBeenCalledOnce();
  });
});
