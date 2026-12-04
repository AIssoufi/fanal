import type { MockMediaState } from './types';

/**
 * State of the mocks of the `/media` routes, shared by their handlers. It lives as long as the
 * page: a reload forgets the descriptions written.
 */
export const mockMediaState: MockMediaState = { altTexts: new Map() };

/** Puts the media of the mocks back as they start, between two tests: no description written. */
export function resetMockMedia(): void {
  mockMediaState.altTexts = new Map();
}
