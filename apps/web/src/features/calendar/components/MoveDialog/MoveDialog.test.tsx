import { act, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PostResponse } from '../../../../api/types';
import { ToastProvider } from '../../../../components/ToastProvider/ToastProvider';
import { MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { mockPostsState } from '../../../../mocks/posts/state';
import type { MockPostSeed } from '../../../../mocks/posts/types';
import { toMockPost } from '../../../../mocks/posts/utils';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { PHONE_MEDIA, TOUCH_MEDIA } from '../../../../styles/media';
import { findAxeViolations } from '../../../../test/axe';
import { type MatchMediaMock, mockMatchMedia } from '../../../../test/media';
import { renderWithRouter } from '../../../../test/router';
import { openTestSession } from '../../../../test/session';
import { MoveDialog } from './MoveDialog';

/** Thursday 3 December 2026, 9 h in Paris. */
const NOW = new Date('2026-12-03T08:00:00Z');

/** Route of the move in the mocks. */
const MOVE_ROUTE = apiUrl('/posts/{post_id}/move');

/**
 * Gives a post of the mocks by its title.
 *
 * @param title The title.
 * @returns The post.
 */
function seedOf(title: string): MockPostSeed {
  const seed = MOCK_POST_SEEDS.find((post) => post.title === title);
  if (!seed) {
    throw new Error(`No post ${title}.`);
  }
  return seed;
}

/**
 * Opens the dialog on a post, with the toasts of the app.
 *
 * @param seed The post; « Portrait de verrier », on 3 December at 12 h, by default.
 * @returns The functions called by the dialog, the user and the render result.
 */
async function openDialog(seed: MockPostSeed = seedOf('Portrait de verrier')) {
  const user = userEvent.setup();
  const onClose = vi.fn();
  const onMoved = vi.fn<(post: PostResponse) => void>();
  const post = toMockPost({ seed, now: NOW.getTime() });
  const view = await renderWithRouter({
    ui: (
      <ToastProvider>
        <MoveDialog opening={{ id: 1, post, isOpen: true }} onClose={onClose} onMoved={onMoved} />
      </ToastProvider>
    ),
    path: '/calendrier',
  });
  return { user, onClose, onMoved, ...view };
}

/**
 * Replaces the value of a field.
 *
 * @param params The label of the field and its value.
 */
async function fill({ label, value }: { label: string; value: string }): Promise<void> {
  const user = userEvent.setup();
  const field = screen.getByLabelText(label);
  await user.clear(field);
  await user.type(field, value);
}

/**
 * Counts the moves that reach the mocks, which still answer them.
 *
 * @returns The bodies sent, which grow with each one.
 */
function recordMoves(): unknown[] {
  const sent: unknown[] = [];
  server.use(
    http.post(MOVE_ROUTE, async ({ request }) => {
      sent.push(await request.clone().json());
      return undefined;
    }),
  );
  return sent;
}

describe('MoveDialog', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders nothing before its first opening', async () => {
    const { container } = await renderWithRouter({ ui: <MoveDialog /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('opens on the day of a drop whose time has passed, the error and the focus on « Heure »', async () => {
    const sent = recordMoves();
    const post = toMockPost({ seed: seedOf('Nouvelles suspensions'), now: NOW.getTime() });
    vi.setSystemTime(new Date('2026-12-03T09:20:00Z'));
    await renderWithRouter({
      ui: (
        <ToastProvider>
          <MoveDialog opening={{ id: 1, post, aimedDate: '2026-12-03', isOpen: true }} />
        </ToastProvider>
      ),
      path: '/calendrier',
    });

    const time = screen.getByLabelText('Heure');
    expect(screen.getByLabelText('Date')).toHaveValue('2026-12-03');
    expect(time).toHaveValue('09:30');
    expect(time).toHaveFocus();
    expect(time).toHaveAccessibleDescription(/Cette heure est passée\./u);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Déplacer' }));
    expect(sent).toEqual([]);

    await fill({ label: 'Heure', value: '11:00' });
    expect(screen.queryByText(/^Cette heure est passée/u)).toBeNull();
  });

  it('opens on the day of a drop without a time, no error, the focus on « Heure »', async () => {
    const post = toMockPost({ seed: seedOf('Nouvelles suspensions'), now: NOW.getTime() });
    await renderWithRouter({
      ui: (
        <ToastProvider>
          <MoveDialog
            opening={{ id: 1, post, aimedDate: '2026-12-04', isTimeAhead: true, isOpen: true }}
          />
        </ToastProvider>
      ),
      path: '/calendrier',
    });

    const time = screen.getByLabelText('Heure');
    expect(screen.getByLabelText('Date')).toHaveValue('2026-12-04');
    expect(time).toHaveValue('09:30');
    expect(time).toHaveFocus();
    expect(screen.queryByText(/^Cette heure est passée/u)).toBeNull();
  });

  it('opens on the date of the post, named and described, the focus on « Date »', async () => {
    const { container } = await openDialog();

    const dialog = screen.getByRole('dialog', { name: 'Déplacer la publication' });
    expect(dialog).toHaveAccessibleDescription(
      /^«\sPortrait de verrier\s» est prévue le jeudi 3\sdécembre à 12\sh\s00\.$/u,
    );
    expect(screen.getByLabelText('Date')).toHaveValue('2026-12-03');
    expect(screen.getByLabelText('Date')).toHaveFocus();
    expect(screen.getByLabelText('Heure')).toHaveValue('12:00');
    expect(screen.getByText('Jeudi 3 décembre à 12 h 00')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  describe('when the main pointer is a finger', () => {
    let media: MatchMediaMock;

    beforeEach(() => {
      media = mockMatchMedia([TOUCH_MEDIA]);
    });

    afterEach(() => {
      media.restore();
    });

    it('opens with the focus on its title, not on « Date »', async () => {
      const { container } = await openDialog();

      expect(screen.getByRole('heading', { name: 'Déplacer la publication' })).toHaveFocus();
      expect(await findAxeViolations(container)).toEqual([]);
    });

    it('opens on its title after a drop whose time has passed, the error on « Heure »', async () => {
      const post = toMockPost({ seed: seedOf('Nouvelles suspensions'), now: NOW.getTime() });
      vi.setSystemTime(new Date('2026-12-03T09:20:00Z'));
      await renderWithRouter({
        ui: (
          <ToastProvider>
            <MoveDialog opening={{ id: 1, post, aimedDate: '2026-12-03', isOpen: true }} />
          </ToastProvider>
        ),
        path: '/calendrier',
      });

      expect(screen.getByRole('heading', { name: 'Déplacer la publication' })).toHaveFocus();
      expect(screen.getByLabelText('Heure')).toHaveAccessibleDescription(
        /Cette heure est passée\./u,
      );
    });

    it('still puts the focus on a missing date', async () => {
      const { user } = await openDialog();

      await user.clear(screen.getByLabelText('Date'));
      await user.click(screen.getByRole('button', { name: 'Déplacer' }));

      expect(screen.getByLabelText('Date')).toHaveFocus();
    });

    it('still puts the focus on the time of a past date', async () => {
      const { user } = await openDialog();

      await fill({ label: 'Date', value: '2026-12-02' });
      await user.click(screen.getByRole('button', { name: 'Déplacer' }));

      expect(screen.getByLabelText('Heure')).toHaveFocus();
    });

    it('keeps the focus where it is when a mouse is plugged in', async () => {
      const { user } = await openDialog();
      await user.click(screen.getByLabelText('Heure'));

      act(() => {
        media.setMatching([]);
      });

      expect(screen.getByLabelText('Heure')).toHaveFocus();
    });
  });

  it('keeps the focus on « Date » in a small window with a mouse', async () => {
    const media = mockMatchMedia([PHONE_MEDIA]);
    try {
      await openDialog();

      expect(screen.getByLabelText('Date')).toHaveFocus();
    } finally {
      media.restore();
    }
  });

  it('offers the usual slots of the accounts of the post', async () => {
    await openDialog(seedOf('Ouverture du week-end'));

    expect(
      await screen.findByText('Créneaux habituels : 09 h 30, 12 h 00, 18 h 00'),
    ).toBeInTheDocument();
  });

  it('moves the post, says where to and closes', async () => {
    const { user, onClose, onMoved } = await openDialog();
    const sent = recordMoves();

    await fill({ label: 'Date', value: '2026-12-05' });
    await user.click(screen.getByRole('button', { name: 'Déplacer' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Publication déplacée au samedi 5 décembre à 12 h 00.',
    );
    expect(sent).toEqual([
      { scheduled_at: '2026-12-05T11:00:00.000Z', seen_scheduled_at: '2026-12-03T11:00:00Z' },
    ]);
    expect(onClose).toHaveBeenCalledOnce();
    expect(onMoved.mock.calls[0]?.[0].scheduled_at).toBe('2026-12-05T11:00:00.000Z');
  });

  it('closes without a request on the same date', async () => {
    const { user, onClose, onMoved } = await openDialog();
    const sent = recordMoves();

    await user.click(screen.getByRole('button', { name: 'Déplacer' }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onMoved).not.toHaveBeenCalled();
    expect(sent).toEqual([]);
  });

  it('refuses a past date before any request, the focus on the time', async () => {
    const { user, onClose } = await openDialog();
    const sent = recordMoves();
    await fill({ label: 'Date', value: '2026-12-02' });

    await user.click(screen.getByRole('button', { name: 'Déplacer' }));

    const time = screen.getByLabelText('Heure');
    expect(time).toHaveAccessibleDescription(
      'Cette heure est passée. Choisissez une date et une heure à venir.',
    );
    expect(time).toHaveFocus();
    expect(sent).toEqual([]);
    expect(onClose).not.toHaveBeenCalled();

    await fill({ label: 'Date', value: '2026-12-05' });
    expect(time).not.toHaveAccessibleDescription();
  });

  it('asks for a missing date, the focus on it', async () => {
    const { user } = await openDialog();
    await user.clear(screen.getByLabelText('Date'));

    await user.click(screen.getByRole('button', { name: 'Déplacer' }));

    expect(screen.getByLabelText('Date')).toHaveAccessibleDescription(
      'Choisissez une date et une heure.',
    );
    expect(screen.getByLabelText('Date')).toHaveFocus();
  });

  it('keeps what was typed after a failure, then tries again', async () => {
    const { user, onClose, onMoved } = await openDialog();
    server.use(http.post(MOVE_ROUTE, () => HttpResponse.error(), { once: true }));
    await fill({ label: 'Date', value: '2026-12-05' });

    await user.click(screen.getByRole('button', { name: 'Déplacer' }));

    expect(
      await screen.findByText(
        'Impossible de déplacer la publication. Vérifiez votre connexion, puis réessayez.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Date')).toHaveValue('2026-12-05');
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    await waitFor(() => {
      expect(onMoved).toHaveBeenCalledOnce();
    });
  });

  it('locks its buttons while the move is saved', async () => {
    const { user } = await openDialog();
    let answer: () => void = () => undefined;
    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });
    server.use(
      http.post(MOVE_ROUTE, async () => {
        await answered;
        return undefined;
      }),
    );
    await fill({ label: 'Date', value: '2026-12-05' });

    await user.click(screen.getByRole('button', { name: 'Déplacer' }));

    const dialog = screen.getByRole('dialog');
    expect(await within(dialog).findByText('Déplacement…')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Annuler' })).toBeDisabled();
    answer();
    expect(await screen.findByRole('status')).toBeInTheDocument();
  });

  it.each([
    [
      { ...seedOf('Portrait de verrier'), scheduledAt: '2026-12-04T11:00:00Z' },
      'Cette publication a changé entre-temps : votre déplacement n’a pas été enregistré.',
    ],
    [
      { ...seedOf('Portrait de verrier'), status: 'published' as const },
      'Trop tard pour déplacer : la publication est en cours d’envoi ou déjà partie.',
    ],
  ])('closes and tells a post changed meanwhile (%#)', async (current, message) => {
    const { user, onClose, onMoved } = await openDialog();
    mockPostsState.savedPosts.set(current.id, current);
    await fill({ label: 'Date', value: '2026-12-05' });

    await user.click(screen.getByRole('button', { name: 'Déplacer' }));

    const toast = await screen.findByRole('alert');
    expect(toast).toHaveTextContent(message);
    expect(onClose).toHaveBeenCalledOnce();
    expect(onMoved).not.toHaveBeenCalled();
    await user.click(within(toast).getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('tells a deleted post as changed', async () => {
    const { user } = await openDialog();
    mockPostsState.deletedIds.add(seedOf('Portrait de verrier').id);
    await fill({ label: 'Date', value: '2026-12-05' });

    await user.click(screen.getByRole('button', { name: 'Déplacer' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('a changé entre-temps');
  });

  it('says that the rest of a daily series follows, before and after', async () => {
    const daily = { ...seedOf('Portrait de verrier'), repeatRule: 'daily' as const };
    mockPostsState.savedPosts.set(daily.id, daily);
    const { user } = await openDialog(daily);
    await fill({ label: 'Date', value: '2026-12-08' });

    expect(
      screen.getByText(
        'Cette publication se répète chaque jour. Les suivantes partiront à partir du mardi 8 décembre, à 12 h 00.',
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Déplacer' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Publication quotidienne déplacée au mardi 8 décembre à 12 h 00. Les suivantes partiront chaque jour à cette heure.',
    );
  });

  describe('« Annuler » of the toast', () => {
    /**
     * Moves « Portrait de verrier » to 5 December and waits for the toast.
     *
     * @returns The user.
     */
    async function moveThenFindToast() {
      const { user } = await openDialog();
      await fill({ label: 'Date', value: '2026-12-05' });
      await user.click(screen.getByRole('button', { name: 'Déplacer' }));
      const toast = await screen.findByRole('status');
      return { user, undo: within(toast).getByRole('button', { name: 'Annuler' }) };
    }

    it('puts the former date back, in one toast', async () => {
      const { user, undo } = await moveThenFindToast();
      const sent = recordMoves();

      await user.click(undo);

      expect(
        await screen.findByText(/^Déplacement annulé : la publication est de nouveau prévue/u),
      ).toHaveTextContent('le jeudi 3 décembre à 12 h 00.');
      expect(sent).toEqual([
        { scheduled_at: '2026-12-03T11:00:00Z', seen_scheduled_at: '2026-12-05T11:00:00.000Z' },
      ]);
      expect(screen.getAllByRole('status')).toHaveLength(1);
    });

    it('refuses a former date that has passed, without a request', async () => {
      const { user, undo } = await moveThenFindToast();
      const sent = recordMoves();
      vi.setSystemTime(new Date('2026-12-03T11:00:00Z'));

      await user.click(undo);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Impossible d’annuler : l’ancienne date est passée.',
      );
      expect(sent).toEqual([]);
    });

    it('tries again after a failure', async () => {
      const { user, undo } = await moveThenFindToast();
      server.use(http.post(MOVE_ROUTE, () => HttpResponse.error(), { once: true }));

      await user.click(undo);
      const failure = await screen.findByRole('alert');
      expect(failure).toHaveTextContent('Impossible de déplacer la publication.');
      await user.click(within(failure).getByRole('button', { name: 'Réessayer' }));

      expect(await screen.findByText(/^Déplacement annulé/u)).toBeInTheDocument();
      expect(screen.queryByRole('alert')).toBeNull();
    });
  });
});
