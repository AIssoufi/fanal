import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../../../api/session/store';
import { openTestSession } from '../../../../test/session';
import { useUserName } from './useUserName';

describe('useUserName', () => {
  it('gives nothing without a session', () => {
    const { result } = renderHook(() => useUserName());

    expect(result.current).toBeUndefined();
  });

  it('gives the full name of the user, and follows the session', () => {
    openTestSession();
    const { result } = renderHook(() => useUserName());

    expect(result.current).toBe('Camille Roux');

    act(() => {
      const { session } = sessionStore.getState();
      if (session) {
        sessionStore.setState({ session: { ...session, user: { ...session.user, name: '  ' } } });
      }
    });
    expect(result.current).toBeUndefined();

    act(() => {
      sessionStore.setState({ session: null });
    });
    expect(result.current).toBeUndefined();
  });
});
