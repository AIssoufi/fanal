import { onlineManager } from '@tanstack/react-query';
import { act, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { POSTS_QUERY_KEY } from '../../../../api/constants';
import { postQueryOptions } from '../../../../api/posts';
import { MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { createTestQueryClient } from '../../../../test/query';
import { renderWithRouter } from '../../../../test/router';
import { openTestSession } from '../../../../test/session';
import {
  type UnscheduleOutcome,
  useUnschedulePost,
  type UseUnschedulePostResult,
} from './useUnschedulePost';

/** Route of the action in the mocks. */
const UNSCHEDULE_ROUTE = apiUrl('/posts/{post_id}/unschedule');

/**
 * Gives the id of a post of the mocks.
 *
 * @param status Status of the post.
 * @returns The id of the first one.
 */
function idOf(status: 'scheduled' | 'published'): string {
  const seed = MOCK_POST_SEEDS.find((post) => post.status === status);
  if (!seed) {
    throw new Error(`No ${status} post.`);
  }
  return seed.id;
}

/**
 * Runs the action on a post, inside a data layer whose reads again are watched.
 *
 * @param postId Id of the post.
 * @returns How the action ended, the data layer and the spy of the reads.
 */
async function runUnschedule(postId: string) {
  const queryClient = createTestQueryClient();
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  const onRender = vi.fn<(result: UseUnschedulePostResult) => void>();
  /** Component that gives the hook to the test. */
  function Probe() {
    onRender(useUnschedulePost());
    return null;
  }
  await renderWithRouter({ ui: <Probe />, path: '/calendrier', queryClient });
  let outcome: UnscheduleOutcome | undefined;
  await act(async () => {
    outcome = await onRender.mock.lastCall?.[0].unschedule(postId);
  });
  await waitFor(() => {
    expect(onRender.mock.lastCall?.[0].isUnscheduling).toBe(false);
  });
  return { outcome, queryClient, invalidate };
}

describe('useUnschedulePost', () => {
  beforeEach(() => {
    openTestSession();
  });

  afterEach(() => {
    onlineManager.setOnline(true);
  });

  it('gives the draft, keeps it in the cache and reads the posts again', async () => {
    const postId = idOf('scheduled');

    const { outcome, queryClient, invalidate } = await runUnschedule(postId);

    expect(outcome).toMatchObject({ kind: 'unscheduled', post: { id: postId, status: 'draft' } });
    expect(queryClient.getQueryData(postQueryOptions(postId).queryKey)).toMatchObject({
      status: 'draft',
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: [POSTS_QUERY_KEY] });
  });

  it('tells a post already gone, and reads the posts again', async () => {
    const { outcome, invalidate } = await runUnschedule(idOf('published'));

    expect(outcome).toEqual({ kind: 'tooLate' });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: [POSTS_QUERY_KEY] });
  });

  it.each([403, 404, 422, 500, 503])('leaves an answer %i to the caller', async (status) => {
    server.use(http.post(UNSCHEDULE_ROUTE, () => HttpResponse.json({}, { status })));

    const { outcome, invalidate } = await runUnschedule(idOf('scheduled'));

    expect(outcome).toEqual({ kind: 'retry' });
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('fails at once while offline, rather than waiting for the network', async () => {
    onlineManager.setOnline(false);
    server.use(http.post(UNSCHEDULE_ROUTE, () => HttpResponse.error()));

    const { outcome } = await runUnschedule(idOf('scheduled'));

    expect(outcome).toEqual({ kind: 'retry' });
  });
});
