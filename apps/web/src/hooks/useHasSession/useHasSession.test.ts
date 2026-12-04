import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../api/session/store';
import { openTestSession } from '../../test/session';
import { useHasSession } from './useHasSession';

describe('useHasSession', () => {
  it('tells that nobody is signed in', () => {
    const { result } = renderHook(() => useHasSession());

    expect(result.current).toBe(false);
  });

  it('follows the session as it opens, expires and opens again', () => {
    openTestSession();
    const { result } = renderHook(() => useHasSession());
    expect(result.current).toBe(true);

    act(() => {
      sessionStore.getState().expireSession();
    });
    expect(result.current).toBe(false);

    act(() => {
      openTestSession();
    });
    expect(result.current).toBe(true);
  });

  it('tells that the session is gone once closed', () => {
    openTestSession();
    const { result } = renderHook(() => useHasSession());

    act(() => {
      sessionStore.getState().closeSession();
    });

    expect(result.current).toBe(false);
  });
});
