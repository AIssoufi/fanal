import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../api/session/store';
import { DEMO_ACCOUNT } from '../../mocks/auth/constants';
import { buildSessionResponse } from '../../test/session';
import { useCanManageTeam } from './useCanManageTeam';

/** Parameters of {@link openSessionAs}. */
interface OpenSessionAsParams {
  /** Role sent by the API, which may be one the app does not know. */
  role: string;
  /** Whether the API says that the account is the shared one of the demo. */
  isDemo?: boolean;
}

/**
 * Opens a session of Maison Lumen with a role in it.
 *
 * @param params The role, and whether the account is the one of the demo.
 */
function openSessionAs({ role, isDemo = false }: OpenSessionAsParams): void {
  const { user } = buildSessionResponse();
  sessionStore.getState().openSession({
    response: buildSessionResponse({
      user: { ...user, is_demo: isDemo },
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
    openSessionAs({ role });

    const { result } = renderHook(() => useCanManageTeam());

    expect(result.current).toBe(canManage);
  });

  it.each(['admin', 'editor', 'viewer'])('refuses the demo account as %s', (role) => {
    openSessionAs({ role, isDemo: true });

    const { result } = renderHook(() => useCanManageTeam());

    expect(result.current).toBe(false);
  });

  it('still refuses the demo account once its session expires', () => {
    openSessionAs({ role: 'admin', isDemo: true });
    const { result } = renderHook(() => useCanManageTeam());

    act(() => {
      sessionStore.getState().expireSession();
    });

    expect(result.current).toBe(false);
  });

  it('keeps the role of an expired session, then refuses once it is closed', () => {
    openSessionAs({ role: 'admin' });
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
