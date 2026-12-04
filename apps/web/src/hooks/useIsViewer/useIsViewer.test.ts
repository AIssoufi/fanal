import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../api/session/store';
import { DEMO_ACCOUNT } from '../../mocks/auth/constants';
import { buildSessionResponse } from '../../test/session';
import { useIsViewer } from './useIsViewer';

/**
 * Opens a session of the demo account with a role in its workspace.
 *
 * @param role Role sent by the API, which may be one the app does not know.
 */
function openSessionAs(role: string): void {
  sessionStore.getState().openSession({
    response: buildSessionResponse({
      workspace: { ...DEMO_ACCOUNT.workspace, role } as typeof DEMO_ACCOUNT.workspace,
    }),
  });
}

describe('useIsViewer', () => {
  it('tells no viewer without a session', () => {
    const { result } = renderHook(() => useIsViewer());

    expect(result.current).toBe(false);
  });

  it.each([
    ['viewer', true],
    ['editor', false],
    ['admin', false],
    ['owner', false],
    ['', false],
    ['Viewer', false],
  ])('answers for the role %j: %s', (role, isViewer) => {
    openSessionAs(role);

    const { result } = renderHook(() => useIsViewer());

    expect(result.current).toBe(isViewer);
  });

  it('keeps the role of an expired session, then forgets it once closed', () => {
    openSessionAs('viewer');
    const { result } = renderHook(() => useIsViewer());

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
