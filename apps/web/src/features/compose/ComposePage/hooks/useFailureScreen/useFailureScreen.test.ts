import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { PostResponse } from '../../../../../api/types';
import { MOCK_POST_SEEDS } from '../../../../../mocks/posts/constants';
import { toMockPost } from '../../../../../mocks/posts/utils';
import { useFailureScreen } from './useFailureScreen';

/**
 * Gives a post of the mocks, as the API answers it.
 *
 * @param status Status of the post that the seed is looked up by.
 * @returns The post.
 */
function postOf(status: PostResponse['status']): PostResponse {
  const seed = MOCK_POST_SEEDS.find((candidate) => candidate.status === status);
  if (!seed) {
    throw new Error(`No ${status} seed.`);
  }
  return toMockPost({ seed, now: Date.now() });
}

describe('useFailureScreen', () => {
  it('stays closed without a post, or for a post that has not failed', () => {
    const { result, rerender } = renderHook(({ post }) => useFailureScreen(post), {
      initialProps: { post: undefined as PostResponse | undefined },
    });
    expect(result.current.isOpen).toBe(false);

    rerender({ post: postOf('scheduled') });
    expect(result.current.isOpen).toBe(false);
  });

  it('opens on a failed post, and stays open once it is sent again or published', () => {
    const failed = postOf('failed');
    const { result, rerender } = renderHook(({ post }) => useFailureScreen(post), {
      initialProps: { post: failed },
    });
    expect(result.current.isOpen).toBe(true);

    rerender({ post: { ...failed, status: 'scheduled' } });
    expect(result.current.isOpen).toBe(true);
    rerender({ post: { ...failed, status: 'published' } });
    expect(result.current.isOpen).toBe(true);
  });

  it('stays closed once closed, even while the post is still failed', () => {
    const failed = postOf('failed');
    const { result, rerender } = renderHook(({ post }) => useFailureScreen(post), {
      initialProps: { post: failed },
    });

    act(() => {
      result.current.close();
    });
    rerender({ post: { ...failed } });

    expect(result.current.isOpen).toBe(false);
  });

  it('opens again on another failed post', () => {
    const failed = postOf('failed');
    const { result, rerender } = renderHook(({ post }) => useFailureScreen(post), {
      initialProps: { post: failed },
    });
    act(() => {
      result.current.close();
    });

    rerender({ post: { ...failed, id: 'autre-publication' } });

    expect(result.current.isOpen).toBe(true);
  });

  it('closes nothing before a screen opened', () => {
    const { result } = renderHook(() => useFailureScreen(undefined));

    act(() => {
      result.current.close();
    });

    expect(result.current.isOpen).toBe(false);
  });
});
