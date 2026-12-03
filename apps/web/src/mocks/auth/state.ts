import type { MockAuthState } from './types';
import { createMockAuthState } from './utils';

/**
 * State of the mocks of the `/auth` routes, shared by their handlers. It lives as long as the
 * page: with the mocks, a reload forgets the cookie, so the next renewal is refused.
 */
export const mockAuthState: MockAuthState = createMockAuthState();

/** Puts the mocks back as they start, between two tests: the demo account alone, no cookie. */
export function resetMockAuth(): void {
  Object.assign(mockAuthState, createMockAuthState());
}
