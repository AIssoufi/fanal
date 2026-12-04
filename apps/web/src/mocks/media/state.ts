import type { MockMediaState } from './types';

/**
 * State of the mocks of the `/media` routes, shared by their handlers. It lives as long as the
 * page: a reload forgets the descriptions written and the media uploaded.
 */
export const mockMediaState: MockMediaState = { altTexts: new Map(), uploaded: [] };

/**
 * Puts the media of the mocks back as they start, between two tests: no description written, no
 * media uploaded.
 */
export function resetMockMedia(): void {
  mockMediaState.altTexts = new Map();
  mockMediaState.uploaded = [];
}
