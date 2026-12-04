import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../api/session/store';
import { DEMO_ACCOUNT } from '../../mocks/auth/constants';
import { buildSessionResponse } from '../../test/session';
import { useCanManageTeam } from './useCanManageTeam';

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

describe('useCanManageTeam', () => {
  it('refuses without a session', () => {
    const { result } = renderHook(() => useCanManageTeam());

    expect(result.current).toBe(false);
  });

  it.each([
    ['admin', true],
    ['editor', false],
    ['viewer', false],
    ['owner', false],
    ['', false],
    ['Admin', false],
  ])('answers for the role %j: %s', (role, canManage) => {
    openSessionAs(role);

    const { result } = renderHook(() => useCanManageTeam());

    expect(result.current).toBe(canManage);
  });

  it('keeps the role of an expired session, then refuses once it is closed', () => {
    openSessionAs('admin');
    const { result } = renderHook(() => useCanManageTeam());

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
