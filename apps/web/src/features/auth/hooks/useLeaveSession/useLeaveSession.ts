import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';

import { sessionStore } from '../../../../api/session/store';
import { composeDraftStore } from '../../../compose/store/composeDraftStore';
import type { AFTER_LOGOUT_PATH, SIGNUP_PATH } from '../../constants/forms';

/** Page that opens once the user signed out. */
export type AfterLogOutPath = typeof AFTER_LOGOUT_PATH | typeof SIGNUP_PATH;

/** Parameters of the function of {@link useLeaveSession}. */
export interface LeaveSessionParams {
  /** Page to open, in place of the one the user leaves. */
  to: AfterLogOutPath;
}

/**
 * Makes the tab forget the user once the API closed the session, after a sign-out or the deletion
 * of the account: a page without session opens, then the session, every read of the API and the
 * draft of the editor, saved or not, go, so that nothing of the user stays in the tab.
 *
 * @returns The function that leaves the session; it ends once everything is forgotten.
 */
export function useLeaveSession(): (params: LeaveSessionParams) => Promise<void> {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useCallback(
    async ({ to }: LeaveSessionParams): Promise<void> => {
      // Leave the signed-in pages first, so that none of them reads the API again once the
      // session and the cache are gone.
      await navigate({ to, replace: true });
      sessionStore.getState().closeSession();
      queryClient.clear();
      composeDraftStore.getState().clearDraft();
    },
    [navigate, queryClient],
  );
}
