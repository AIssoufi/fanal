import type { PostResponse } from '../api/types';
import { MOCK_POST_SEEDS } from '../mocks/posts/constants';
import { toMockPost } from '../mocks/posts/utils';

/**
 * Gives the first post of the mocks as the API answers it, for a test to change.
 *
 * @param now Time of the request, which dates its last change.
 * @returns The post.
 */
export function firstMockPost(now: Date): PostResponse {
  const [seed] = MOCK_POST_SEEDS;
  if (!seed) {
    throw new Error('The mocks lack posts.');
  }
  return toMockPost({ seed, now: now.getTime() });
}
