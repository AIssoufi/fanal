import { useMemo } from 'react';
import { useStore } from 'zustand';

import { sessionStore } from '../../../../api/session/store';
import type { SessionSummary } from '../../types';
import { toSessionSummary } from '../../utils';

/**
 * Gives what the navigation shows of the signed-in user and of their workspace, from the session
 * store, and follows it as sessions open and end. Once the session expires, the navigation keeps
 * showing the names of the expired one under the session expired dialog.
 *
 * @returns The names of the user and of the workspace, or `undefined` without any session.
 */
export function useSessionSummary(): SessionSummary | undefined {
  const session = useStore(sessionStore, (state) => state.session);
  const expiredSession = useStore(sessionStore, (state) => state.expiredSession);
  return useMemo(() => toSessionSummary(session ?? expiredSession), [session, expiredSession]);
}
