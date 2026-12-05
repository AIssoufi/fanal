import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../api/session/store';
import type { Role } from '../../api/types';
import { DEMO_ACCOUNT } from '../../mocks/auth/constants';
import { mockAccountOn } from '../../test/accounts';
import { buildSessionResponse, openEditorTestSession } from '../../test/session';
import { type UseRequiresReviewParams, useRequiresReview } from './useRequiresReview';

/** The Facebook page of the mocks, whose settings ask a review of the editors. */
const FACEBOOK = mockAccountOn('facebook');

/** The LinkedIn page of the mocks, whose settings ask none. */
const LINKEDIN = mockAccountOn('linkedin');

/**
 * Opens a session of the demo account whose workspace says whether its posts need a review.
 *
 * @param requiresReview Flag sent by the API, which may be a value of another type.
 * @param role Role of the user; an editor by default.
 */
function openSessionWith(requiresReview: unknown, role: Role = 'editor'): void {
  sessionStore.getState().openSession({
    response: buildSessionResponse({
      workspace: {
        ...DEMO_ACCOUNT.workspace,
        role,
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

  it('asks a review of an editor who posts on an account that asks one', async () => {
    await openEditorTestSession();
    const { result, rerender } = renderHook<boolean, UseRequiresReviewParams>(
      ({ accounts }) => useRequiresReview({ accounts }),
      { initialProps: { accounts: [LINKEDIN] } },
    );
    expect(result.current).toBe(false);

    rerender({ accounts: [LINKEDIN, FACEBOOK] });
    expect(result.current).toBe(true);

    rerender({ accounts: undefined });
    expect(result.current).toBe(false);
  });

  it('asks no review of an admin on an account that asks one', () => {
    openSessionWith(false, 'admin');

    const { result } = renderHook(() =>
      useRequiresReview({ accounts: [FACEBOOK], isSentBack: true }),
    );

    expect(result.current).toBe(false);
  });

  it('asks a review again of an editor whose post a review sent back', async () => {
    await openEditorTestSession();

    const { result } = renderHook(() =>
      useRequiresReview({ accounts: [LINKEDIN], isSentBack: true }),
    );

    expect(result.current).toBe(true);
  });

  it('answers no without a session, whatever the post', () => {
    const { result } = renderHook(() =>
      useRequiresReview({ accounts: [FACEBOOK], isSentBack: true }),
    );

    expect(result.current).toBe(false);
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
