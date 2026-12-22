import { onlineManager } from '@tanstack/react-query';
import { act, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { POSTS_QUERY_KEY } from '../../../../api/constants';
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
  await renderWithRouter({ ui: <Probe />, path: '/calendrier', queryClient });
  const getHook = () => {
    const result = onRender.mock.lastCall?.[0];
    if (!result) {
      throw new Error('The hook never ran.');
    }
    return result;
  };
  return { getHook, invalidate };
}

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
});
