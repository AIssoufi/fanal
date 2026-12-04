import type { MockReviewsState } from './types';

/**
 * State of the mocks of the reviews, shared by their handlers. It lives as long as the page: a
 * reload forgets the submissions and the decisions written.
 */
export const mockReviewsState: MockReviewsState = { events: new Map() };

/** Puts the reviews of the mocks back as they start, between two tests: none written. */
export function resetMockReviews(): void {
  mockReviewsState.events = new Map();
}
