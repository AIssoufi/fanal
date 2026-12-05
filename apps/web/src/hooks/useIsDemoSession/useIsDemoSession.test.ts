import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../api/session/store';
import { openDemoTestSession, openTestSession } from '../../test/session';
import { useIsDemoSession } from './useIsDemoSession';

describe('useIsDemoSession', () => {
  it('tells that nobody is signed in to the demo without a session', () => {
    const { result } = renderHook(() => useIsDemoSession());

    expect(result.current).toBe(false);
  });

  it('tells that another account is not the demo', () => {
    openTestSession();

    const { result } = renderHook(() => useIsDemoSession());

    expect(result.current).toBe(false);
  });

  it('tells a demo session, and keeps telling it once the session expires', async () => {
    await openDemoTestSession();
    const { result } = renderHook(() => useIsDemoSession());
    expect(result.current).toBe(true);

    act(() => {
      sessionStore.getState().expireSession();
    });

    expect(result.current).toBe(true);
  });

  it('forgets the demo once the session closes', async () => {
    await openDemoTestSession();
    const { result } = renderHook(() => useIsDemoSession());

    act(() => {
      sessionStore.getState().closeSession();
    });

    expect(result.current).toBe(false);
  });

  it('follows a change of account in the tab', async () => {
    await openDemoTestSession();
    const { result } = renderHook(() => useIsDemoSession());

    act(() => {
      openTestSession();
    });

    expect(result.current).toBe(false);
  });
});
