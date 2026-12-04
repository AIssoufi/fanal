import type { MockPostsState } from './types';

/**
 * State of the mocks of the `/posts` routes, shared by their handlers. It lives as long as the
 * page: a reload brings the deleted drafts back and forgets the posts written.
 */
export const mockPostsState: MockPostsState = { deletedIds: new Set(), savedPosts: new Map() };

/** Puts the posts of the mocks back as they start, between two tests: none written or deleted. */
export function resetMockPosts(): void {
  mockPostsState.deletedIds = new Set();
  mockPostsState.savedPosts = new Map();
}
