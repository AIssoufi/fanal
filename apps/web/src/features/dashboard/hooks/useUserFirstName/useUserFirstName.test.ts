import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../../../api/session/store';
import { openTestSession } from '../../../../test/session';
import { useUserFirstName } from './useUserFirstName';

describe('useUserFirstName', () => {
  it('gives nothing without a session', () => {
    const { result } = renderHook(() => useUserFirstName());

    expect(result.current).toBeUndefined();
  });

  it('gives the first name of the user, and follows the session', () => {
    openTestSession();
    const { result } = renderHook(() => useUserFirstName());

    expect(result.current).toBe('Camille');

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
