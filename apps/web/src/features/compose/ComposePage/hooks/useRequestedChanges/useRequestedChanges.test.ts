import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import type { PostEventResponse, PostResponse } from '../../../../../api/types';
import { MOCK_POST_SEEDS } from '../../../../../mocks/posts/constants';
import { mockPostsState } from '../../../../../mocks/posts/state';
import { toMockPost } from '../../../../../mocks/posts/utils';
import { mockReviewsState } from '../../../../../mocks/reviews/state';
import { server } from '../../../../../mocks/server';
import { apiUrl } from '../../../../../mocks/utils';
import { createQueryWrapper } from '../../../../../test/query';
import { openTestSession } from '../../../../../test/session';
import { useRequestedChanges } from './useRequestedChanges';

/** Request of changes of Camille Roux on the post of the tests. */
const REQUEST: PostEventResponse = {
  kind: 'changes_requested',
  member: { id: 'camille', name: 'Camille Roux' },
  at: '2026-12-04T09:00:00Z',
  comment: 'Ajoutez le prix des suspensions.',
};

/** Submission of Hugo Martin, before the request. */
const SUBMISSION: PostEventResponse = {
  kind: 'submitted',
  member: { id: 'hugo', name: 'Hugo Martin' },
  at: '2026-12-03T17:42:00Z',
  comment: null,
};

/** Parameters of {@link savePost}. */
interface SavePostParams {
  /** Status of the post. */
  status: PostResponse['status'];
  /** Its submissions and decisions, the oldest first. */
  events: PostEventResponse[];
}

/**
 * Saves a post of the mocks with a status and a history.
 *
 * @param params The status of the post and its events.
 * @returns The post, as the API answers it.
 */
function savePost({ status, events }: SavePostParams): PostResponse {
  const [seed] = MOCK_POST_SEEDS;
  if (!seed) {
    throw new Error('The mocks have no post.');
  }
  const saved = { ...seed, status };
  mockPostsState.savedPosts.set(saved.id, saved);
  mockReviewsState.events.set(saved.id, events);
  return toMockPost({ seed: saved, now: Date.now() });
}

describe('useRequestedChanges', () => {
  it('gives the request of changes of a post sent back', async () => {
    openTestSession();
    const post = savePost({ status: 'changes_requested', events: [SUBMISSION, REQUEST] });

    const { result } = renderHook(() => useRequestedChanges(post), {
      wrapper: createQueryWrapper(),
    });

    expect(result.current).toBeNull();
    await waitFor(() => {
      expect(result.current).toEqual(REQUEST);
    });
  });

  it('gives none once the post was submitted again after the request', async () => {
    openTestSession();
    const post = savePost({
      status: 'changes_requested',
      events: [SUBMISSION, REQUEST, SUBMISSION],
    });
    let reads = 0;
    server.use(
      http.get(apiUrl('/posts/{post_id}/history'), () => {
        reads += 1;
        return HttpResponse.json({ items: [SUBMISSION, REQUEST] });
      }),
    );

    const { result } = renderHook(() => useRequestedChanges(post), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(reads).toBe(1);
    });
    expect(result.current).toBeNull();
  });

  it.each(['draft', 'pending_review', 'scheduled'] as const)(
    'reads no history for a post %s',
    async (status) => {
      openTestSession();
      const post = savePost({ status, events: [SUBMISSION, REQUEST] });
      let reads = 0;
      server.use(
        http.get(apiUrl('/posts/{post_id}/history'), () => {
          reads += 1;
          return HttpResponse.json({ items: [REQUEST] });
        }),
      );

      const { result } = renderHook(() => useRequestedChanges(post), {
        wrapper: createQueryWrapper(),
      });

      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(result.current).toBeNull();
      expect(reads).toBe(0);
    },
  );

  it('forgets the request once the post is submitted again, its history still in memory', async () => {
    openTestSession();
    const post = savePost({ status: 'changes_requested', events: [SUBMISSION, REQUEST] });
    const { result, rerender } = renderHook((shown: PostResponse) => useRequestedChanges(shown), {
      wrapper: createQueryWrapper(),
      initialProps: post,
    });
    await waitFor(() => {
      expect(result.current).toEqual(REQUEST);
    });

    rerender({ ...post, status: 'pending_review' });

    expect(result.current).toBeNull();
  });

  it('gives none without a post', () => {
    const { result } = renderHook(() => useRequestedChanges(undefined), {
      wrapper: createQueryWrapper(),
    });

    expect(result.current).toBeNull();
  });

  it('gives none when the history cannot be read', async () => {
    openTestSession();
    const post = savePost({ status: 'changes_requested', events: [REQUEST] });
    let reads = 0;
    server.use(
      http.get(apiUrl('/posts/{post_id}/history'), () => {
        reads += 1;
        return HttpResponse.json({ status: 500 }, { status: 500 });
      }),
    );

    const { result } = renderHook(() => useRequestedChanges(post), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(reads).toBeGreaterThan(0);
    });
    expect(result.current).toBeNull();
  });
});
