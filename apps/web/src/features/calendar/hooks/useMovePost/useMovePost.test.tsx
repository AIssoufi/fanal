import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { POSTS_QUERY_KEY, PROBLEM_TYPE_BASE } from '../../../../api/constants';
import { ToastProvider } from '../../../../components/ToastProvider/ToastProvider';
import { MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { toMockPost } from '../../../../mocks/posts/utils';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { createTestQueryClient } from '../../../../test/query';
import { renderWithRouter } from '../../../../test/router';
import { openTestSession } from '../../../../test/session';
import { type MoveOutcome, useMovePost, type UseMovePostResult } from './useMovePost';

/** New date of the moves of the tests. */
const NEW_DATE = '2027-01-14T11:00:00.000Z';

/** Route of the move in the mocks. */
const MOVE_ROUTE = apiUrl('/posts/{post_id}/move');

/**
 * Gives a scheduled post of the mocks.
 *
 * @returns The post, as the API answers it.
 */
function scheduledPost() {
  const seed = MOCK_POST_SEEDS.find(({ status }) => status === 'scheduled');
  if (!seed) {
    throw new Error('No scheduled post.');
  }
  return toMockPost({ seed, now: Date.UTC(2026, 11, 3, 8) });
}

/**
 * Runs the hook inside a router and a data layer, whose reads again are watched.
 *
 * @returns How to read the hook, and the spy of the reads.
 */
async function renderMovePost() {
  const queryClient = createTestQueryClient();
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  const onRender = vi.fn<(result: UseMovePostResult) => void>();
  /** Component that gives the hook to the test. */
  function Probe() {
    onRender(useMovePost());
    return null;
  }
  await renderWithRouter({
    ui: (
      <ToastProvider>
        <Probe />
      </ToastProvider>
    ),
    path: '/calendrier',
    queryClient,
  });
  const getHook = () => {
    const result = onRender.mock.lastCall?.[0];
    if (!result) {
      throw new Error('The hook never ran.');
    }
    return result;
  };
  return { getHook, invalidate };
}

/**
 * Builds the answer of the API to a refused move.
 *
 * @param params The status and the code of the problem.
 * @returns The answer.
 */
function refusal({ status, code }: { status: number; code: string }) {
  return HttpResponse.json(
    { type: `${PROBLEM_TYPE_BASE}${code}`, title: 'Refused', status },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

/** Refusals whose toast is the same for a move and for its « Annuler ». */
const SHARED_REFUSALS = [
  [
    { status: 409, code: 'post-already-sent' },
    'Trop tard pour déplacer : la publication est en cours d’envoi ou déjà partie.',
  ],
  [
    { status: 409, code: 'post-move-failed-post' },
    'Cette publication est en échec : sa date n’a pas changé. Ouvrez-la pour la réessayer ou la modifier.',
  ],
  [
    { status: 403, code: 'role-not-allowed' },
    'Vous avez désormais un accès en lecture : la date n’a pas changé. Demandez l’accès rédacteur à un administrateur.',
  ],
  [
    { status: 403, code: 'post-move-admin-only' },
    'Cette publication est en cours de validation. Seul un administrateur peut changer sa date.',
  ],
  [
    { status: 403, code: 'post-move-review-required' },
    'Une publication déjà validée ne se déplace pas. Annulez sa programmation pour changer la date, puis soumettez-la de nouveau.',
  ],
] as const;

describe('useMovePost', () => {
  beforeEach(() => {
    openTestSession();
  });

  it('gives the post moved and reads the posts again', async () => {
    const post = scheduledPost();
    server.use(http.post(MOVE_ROUTE, () => HttpResponse.json({ ...post, scheduled_at: NEW_DATE })));
    const { getHook, invalidate } = await renderMovePost();

    let outcome: MoveOutcome | undefined;
    await act(async () => {
      outcome = await getHook().move({ post, scheduledAt: NEW_DATE });
    });

    expect(outcome).toMatchObject({ kind: 'moved', post: { scheduled_at: NEW_DATE } });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: [POSTS_QUERY_KEY] });
    await waitFor(() => {
      expect(getHook().isMoving).toBe(false);
    });
  });

  it('fails at once while offline, rather than waiting for the network', async () => {
    onlineManager.setOnline(false);
    server.use(http.post(MOVE_ROUTE, () => HttpResponse.error()));
    const { getHook, invalidate } = await renderMovePost();

    let outcome: MoveOutcome | undefined;
    await act(async () => {
      outcome = await getHook().move({ post: scheduledPost(), scheduledAt: NEW_DATE });
    });

    expect(outcome).toEqual({ kind: 'retry' });
    expect(invalidate).not.toHaveBeenCalled();
  });

  it.each([
    ...SHARED_REFUSALS,
    [
      { status: 409, code: 'post-changed' },
      'Cette publication a changé entre-temps : votre déplacement n’a pas été enregistré.',
    ],
    [
      { status: 404, code: 'post-not-found' },
      'Cette publication a changé entre-temps : votre déplacement n’a pas été enregistré.',
    ],
  ] as const)('says why the move is refused for %j, and reads again', async (problem, message) => {
    server.use(http.post(MOVE_ROUTE, () => refusal(problem)));
    const { getHook, invalidate } = await renderMovePost();

    await act(async () => {
      await getHook().move({ post: scheduledPost(), scheduledAt: NEW_DATE });
    });

    const toast = await screen.findByRole('alert');
    expect(toast).toHaveTextContent(message);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: [POSTS_QUERY_KEY] });
    await userEvent.setup().click(within(toast).getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([403, 409])('leaves an unknown %i to the caller, to try again', async (status) => {
    server.use(http.post(MOVE_ROUTE, () => refusal({ status, code: 'other' })));
    const { getHook, invalidate } = await renderMovePost();

    let outcome: MoveOutcome | undefined;
    await act(async () => {
      outcome = await getHook().move({ post: scheduledPost(), scheduledAt: NEW_DATE });
    });

    expect(outcome).toEqual({ kind: 'retry' });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it.each([
    ...SHARED_REFUSALS,
    [
      { status: 409, code: 'post-changed' },
      'Cette publication a changé entre-temps : l’annulation n’a pas été enregistrée.',
    ],
    [
      { status: 404, code: 'post-not-found' },
      'Cette publication a changé entre-temps : l’annulation n’a pas été enregistrée.',
    ],
  ] as const)(
    'says why « Annuler » is refused for %j, and reads again',
    async (problem, message) => {
      // The former date must still be ahead: « Annuler » is refused at once otherwise.
      const post = { ...scheduledPost(), scheduled_at: '2099-01-14T11:00:00Z' };
      server.use(
        http.post(MOVE_ROUTE, () => HttpResponse.json({ ...post, scheduled_at: NEW_DATE })),
      );
      const { getHook, invalidate } = await renderMovePost();
      await act(async () => {
        await getHook().move({ post, scheduledAt: NEW_DATE });
      });
      server.use(http.post(MOVE_ROUTE, () => refusal(problem)));
      invalidate.mockClear();

      await userEvent.setup().click(await screen.findByRole('button', { name: 'Annuler' }));

      const toast = await screen.findByRole('alert');
      expect(toast).toHaveTextContent(message);
      expect(within(toast).getByRole('button', { name: 'Fermer' })).toBeInTheDocument();
      expect(screen.queryByText(/^Publication/u)).toBeNull();
      expect(invalidate).toHaveBeenCalledWith({ queryKey: [POSTS_QUERY_KEY] });
    },
  );
});
