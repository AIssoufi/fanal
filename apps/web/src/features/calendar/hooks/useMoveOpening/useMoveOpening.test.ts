import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { PostResponse } from '../../../../api/types';
import { MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { toMockPost } from '../../../../mocks/posts/utils';
import { useMoveOpening } from './useMoveOpening';

/** Two posts of the mocks. */
const POSTS = MOCK_POST_SEEDS.slice(0, 2).map((seed) =>
  toMockPost({ seed, now: Date.UTC(2026, 11, 3, 8) }),
);

describe('useMoveOpening', () => {
  it('opens on a post, closes without forgetting it, then opens afresh', () => {
    const { result } = renderHook(() => useMoveOpening(POSTS));
    expect(result.current.opening).toBeUndefined();

    act(() => {
      result.current.openMove(POSTS[0]?.id ?? '');
    });
    expect(result.current.opening).toEqual({ id: 1, post: POSTS[0], isOpen: true });

    act(() => {
      result.current.closeMove();
    });
    expect(result.current.opening).toEqual({ id: 1, post: POSTS[0], isOpen: false });

    act(() => {
      result.current.openMove(POSTS[1]?.id ?? '');
    });
    expect(result.current.opening).toEqual({ id: 2, post: POSTS[1], isOpen: true });
  });

  it('opens on the day of a drop, then forgets that day at the next opening', () => {
    const { result } = renderHook(() => useMoveOpening(POSTS));
    const [post] = POSTS;
    if (!post) {
      throw new Error('No post.');
    }

    act(() => {
      result.current.openMoveOn({ post, aimedDate: '2026-12-03' });
    });
    expect(result.current.opening).toEqual({ id: 1, post, aimedDate: '2026-12-03', isOpen: true });

    act(() => {
      result.current.openMove(post.id);
    });
    expect(result.current.opening).toEqual({ id: 2, post, isOpen: true });

    act(() => {
      result.current.openMoveOn({ post, aimedDate: '2026-12-04', isTimeAhead: true });
    });
    expect(result.current.opening).toMatchObject({ aimedDate: '2026-12-04', isTimeAhead: true });
  });

  it('keeps the post as the user saw it when the list is read again', () => {
    const { result, rerender } = renderHook(
      ({ posts }: { posts: PostResponse[] }) => useMoveOpening(posts),
      { initialProps: { posts: POSTS } },
    );
    act(() => {
      result.current.openMove(POSTS[0]?.id ?? '');
    });

    rerender({ posts: POSTS.map((post) => ({ ...post, scheduled_at: null })) });

    expect(result.current.opening?.post).toBe(POSTS[0]);
  });

  it('opens nothing for an unknown post, nor closes what never opened', () => {
    const { result } = renderHook(() => useMoveOpening([]));

    act(() => {
      result.current.openMove('unknown');
      result.current.closeMove();
    });

    expect(result.current.opening).toBeUndefined();
  });
});
