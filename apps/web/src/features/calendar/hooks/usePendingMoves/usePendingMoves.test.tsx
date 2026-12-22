import { act, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PostResponse } from '../../../../api/types';
import { ToastProvider } from '../../../../components/ToastProvider/ToastProvider';
import { MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { toMockPost } from '../../../../mocks/posts/utils';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { renderWithRouter } from '../../../../test/router';
import { openTestSession } from '../../../../test/session';
import {
  usePendingMoves,
  type UsePendingMovesParams,
  type UsePendingMovesResult,
} from './usePendingMoves';

/** Thursday 3 December 2026, 9 h in Paris. */
const NOW = new Date('2026-12-03T08:00:00Z');

/** New date of the moves of the tests. */
const NEW_DATE = '2027-01-14T11:00:00.000Z';

/** Route of the move in the mocks. */
const MOVE_ROUTE = apiUrl('/posts/{post_id}/move');

/** Two scheduled posts of the mocks. */
const [FIRST, SECOND] = MOCK_POST_SEEDS.filter(({ status }) => status === 'scheduled').map((seed) =>
  toMockPost({ seed, now: NOW.getTime() }),
) as [PostResponse, PostResponse];

/**
 * Runs the hook with the toasts of the app.
 *
 * @returns How to read the hook, and the function called at the end of each move.
 */
async function renderPendingMoves() {
  const onSettled = vi.fn<NonNullable<UsePendingMovesParams['onSettled']>>();
  const onRender = vi.fn<(result: UsePendingMovesResult) => void>();
  /** Component that gives the hook to the test. */
  function Probe() {
    onRender(usePendingMoves({ onSettled }));
    return null;
  }
  await renderWithRouter({
    ui: (
      <ToastProvider>
        <Probe />
      </ToastProvider>
    ),
    path: '/calendrier',
  });
  const getHook = () => {
    const result = onRender.mock.lastCall?.[0];
    if (!result) {
      throw new Error('The hook never ran.');
    }
    return result;
  };
  return { getHook, onSettled };
}

describe('usePendingMoves', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('saves two posts at once, each with its own end', async () => {
    server.use(
      http.post(MOVE_ROUTE, ({ params }) =>
        params.post_id === SECOND.id ? HttpResponse.json({}, { status: 500 }) : undefined,
      ),
    );
    const { getHook, onSettled } = await renderPendingMoves();
    expect(getHook().pendingMoves).toEqual([]);

    act(() => {
      getHook().saveMove({ post: FIRST, scheduledAt: NEW_DATE });
      getHook().saveMove({ post: SECOND, scheduledAt: NEW_DATE });
    });
    expect(getHook().pendingMoves).toEqual([
      { post: FIRST, scheduledAt: NEW_DATE, isSlow: false },
      { post: SECOND, scheduledAt: NEW_DATE, isSlow: false },
    ]);

    await waitFor(() => {
      expect(onSettled).toHaveBeenCalledTimes(2);
    });
    const ends = onSettled.mock.calls.map(([{ post }, { kind }]) => [post.id, kind]);
    expect(ends).toEqual(
      expect.arrayContaining([
        [FIRST.id, 'moved'],
        [SECOND.id, 'retry'],
      ]),
    );
    expect(getHook().pendingMoves).toEqual([]);
  });

  it('knows the post just moved until its toast goes away', async () => {
    const { getHook } = await renderPendingMoves();

    act(() => {
      getHook().saveMove({ post: FIRST, scheduledAt: NEW_DATE });
    });
    await waitFor(() => {
      expect(getHook().movedId).toBe(FIRST.id);
    });
    act(() => {
      screen.getByRole('button', { name: 'Annuler' }).click();
    });

    await waitFor(() => {
      expect(getHook().movedId).toBeUndefined();
    });
  });
});
