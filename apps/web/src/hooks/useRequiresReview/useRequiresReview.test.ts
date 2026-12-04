import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../api/session/store';
import { DEMO_ACCOUNT } from '../../mocks/auth/constants';
import { buildSessionResponse } from '../../test/session';
import { useRequiresReview } from './useRequiresReview';

/**
 * Opens a session of the demo account whose workspace says whether its posts need a review.
 *
 * @param requiresReview Flag sent by the API, which may be a value of another type.
 */
function openSessionWith(requiresReview: unknown): void {
  sessionStore.getState().openSession({
    response: buildSessionResponse({
      workspace: {
        ...DEMO_ACCOUNT.workspace,
        role: 'editor',
        requires_review: requiresReview,
      } as unknown as typeof DEMO_ACCOUNT.workspace,
    }),
  });
}

describe('useRequiresReview', () => {
  it('answers no without a session', () => {
    const { result } = renderHook(() => useRequiresReview());

    expect(result.current).toBe(false);
  });

  it.each([
    [true, true],
    [false, false],
    ['true', false],
    [1, false],
    [null, false],
    [undefined, false],
  ])('answers for the flag %j: %s', (flag, requiresReview) => {
    openSessionWith(flag);

    const { result } = renderHook(() => useRequiresReview());

    expect(result.current).toBe(requiresReview);
  });

  it('keeps the flag of an expired session, then answers no once it is closed', () => {
    openSessionWith(true);
    const { result } = renderHook(() => useRequiresReview());

    act(() => {
      sessionStore.getState().expireSession();
    });
    expect(result.current).toBe(true);

    act(() => {
      sessionStore.getState().closeSession();
    });
    expect(result.current).toBe(false);
  });
});
