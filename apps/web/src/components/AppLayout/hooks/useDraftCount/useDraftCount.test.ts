import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { POSTS_QUERY_KEY } from '../../../../api/constants';
import { mockPostsState } from '../../../../mocks/posts/state';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { createQueryWrapper, createTestQueryClient } from '../../../../test/query';
import { openTestSession } from '../../../../test/session';
import { useDraftCount } from './useDraftCount';

/** Id of the draft "Live depuis l’atelier" of the mocks. */
const LIVE_DRAFT_ID = '3f0a1b2c-0002-4d5e-9f60-718293a4b5c6';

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

describe('useDraftCount', () => {
  it('gives nothing without a session, and reads nothing', () => {
    const requests = countPostReads();

    const { result } = renderHook(() => useDraftCount(), { wrapper: createQueryWrapper() });

    expect(result.current).toBeUndefined();
    expect(requests.count).toBe(0);
  });

  it('counts the drafts of the workspace, leaving out the scheduled post', async () => {
    openTestSession();

    const { result } = renderHook(() => useDraftCount(), { wrapper: createQueryWrapper() });

    expect(result.current).toBeUndefined();
    await waitFor(() => {
      expect(result.current).toBe(4);
    });
  });

  it('counts again once the lists of the posts are read again', async () => {
    openTestSession();
    const queryClient = createTestQueryClient();
    const { result } = renderHook(() => useDraftCount(), {
      wrapper: createQueryWrapper(queryClient),
    });
    await waitFor(() => {
      expect(result.current).toBe(4);
    });

    mockPostsState.deletedIds.add(LIVE_DRAFT_ID);
    await queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });

    await waitFor(() => {
      expect(result.current).toBe(3);
    });
  });

  it('counts zero for a workspace without drafts', async () => {
    server.use(http.get(apiUrl('/posts'), () => HttpResponse.json({ items: [] })));
    openTestSession();

    const { result } = renderHook(() => useDraftCount(), { wrapper: createQueryWrapper() });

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

    const { result } = renderHook(() => useDraftCount(), { wrapper: createQueryWrapper() });

    await waitFor(() => {
      expect(requests.count).toBe(3);
    });
    expect(result.current).toBeUndefined();
  });
});
