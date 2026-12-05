import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { POSTS_QUERY_KEY } from '../../../../api/constants';
import { MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { mockPostsState } from '../../../../mocks/posts/state';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { createQueryWrapper, createTestQueryClient } from '../../../../test/query';
import {
  openReviewedEditorTestSession,
  openTestSession,
  openViewerTestSession,
} from '../../../../test/session';
import { usePendingReviewCount } from './usePendingReviewCount';

/** Id of "Nouvelles suspensions", which waits for a review. */
const PENDING_ID = MOCK_POST_SEEDS.find(({ status }) => status === 'pending_review')?.id ?? '';

/**
 * Counts the requests that reach `GET /posts`, which the mocks still answer.
 *
 * @returns The requests so far.
 */
function countPostReads(): { count: number } {
  const requests = { count: 0 };
  server.use(
    http.get(apiUrl('/posts'), () => {
      requests.count += 1;
      return undefined;
    }),
  );
  return requests;
}

describe('usePendingReviewCount', () => {
  it('gives nothing without a session, and reads nothing', () => {
    const requests = countPostReads();

    const { result } = renderHook(() => usePendingReviewCount(), {
      wrapper: createQueryWrapper(),
    });

    expect(result.current).toBeUndefined();
    expect(requests.count).toBe(0);
  });

  it('counts the posts that wait for a review, for an admin', async () => {
    openTestSession();

    const { result } = renderHook(() => usePendingReviewCount(), {
      wrapper: createQueryWrapper(),
    });

    expect(result.current).toBeUndefined();
    await waitFor(() => {
      expect(result.current).toBe(2);
    });
  });

  it.each([
    ['a viewer', openViewerTestSession],
    ['an editor', openReviewedEditorTestSession],
  ])('reads nothing for %s', async (_role, openSession) => {
    const requests = countPostReads();
    await openSession();

    const { result } = renderHook(() => usePendingReviewCount(), {
      wrapper: createQueryWrapper(),
    });

    expect(result.current).toBeUndefined();
    expect(requests.count).toBe(0);
  });

  it('counts again once the lists of the posts are read again', async () => {
    openTestSession();
    const queryClient = createTestQueryClient();
    const { result } = renderHook(() => usePendingReviewCount(), {
      wrapper: createQueryWrapper(queryClient),
    });
    await waitFor(() => {
      expect(result.current).toBe(2);
    });

    mockPostsState.deletedIds.add(PENDING_ID);
    await queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });

    await waitFor(() => {
      expect(result.current).toBe(1);
    });
  });

  it('counts zero when no post waits', async () => {
    server.use(http.get(apiUrl('/posts'), () => HttpResponse.json({ items: [] })));
    openTestSession();

    const { result } = renderHook(() => usePendingReviewCount(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current).toBe(0);
    });
  });

  it('gives nothing when the API fails', async () => {
    const requests = { count: 0 };
    server.use(
      http.get(apiUrl('/posts'), () => {
        requests.count += 1;
        return new HttpResponse(null, { status: 500 });
      }),
    );
    openTestSession();

    const { result } = renderHook(() => usePendingReviewCount(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(requests.count).toBe(3);
    });
    expect(result.current).toBeUndefined();
  });
});
