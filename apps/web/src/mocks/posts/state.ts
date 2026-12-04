import type { MockPostsState } from './types';

/**
 * State of the mocks of the `/posts` routes, shared by their handlers. It lives as long as the
 * page: a reload brings the deleted drafts back.
 */
export const mockPostsState: MockPostsState = { deletedIds: new Set() };

/** Puts the posts of the mocks back as they start, between two tests: none deleted. */
export function resetMockPosts(): void {
  mockPostsState.deletedIds = new Set();
}
