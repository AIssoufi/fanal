import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCallback, useState } from 'react';

import { logOut } from '../../../../api/auth';
import { sessionStore } from '../../../../api/session/store';
import { useToast } from '../../../../hooks/useToast/useToast';
import { composeDraftStore } from '../../../compose/store/composeDraftStore';
import { AFTER_LOGOUT_PATH, SIGNUP_PATH } from '../../constants/forms';
import { AUTH_MESSAGES } from '../../constants/messages';

/** Page that opens once the user signed out. */
export type AfterLogOutPath = typeof AFTER_LOGOUT_PATH | typeof SIGNUP_PATH;

/** Parameters of `logOut` of {@link LogOut}. */
export interface LogOutParams {
  /**
   * Page to open once signed out: the sign-up page for « Créer mon compte » of the demo.
   *
   * @default '/connexion'
   */
  to?: AfterLogOutPath;
}

/** What {@link useLogOut} gives to the buttons that sign out. */
export interface LogOut {
  /** Signs out, then opens the sign-in page or the one asked; tells a failure in a toast. */
  logOut: (params?: LogOutParams) => Promise<void>;
  /** Whether a sign-out is on its way, to disable the buttons that send it. */
  isLoggingOut: boolean;
}

/**
 * Signs the user out, from the profile or the sidebar: the API closes the session of the cookie,
 * then the sign-in page opens, or the sign-up page when a visitor of the demo creates their account, and the tab forgets the session, every read of the API and the
 * draft of the editor, saved or not, so that nothing of the user stays in the tab.
 *
 * When the API cannot be reached or fails, the user stays signed in, and an error toast offers to
 * try again: forgetting the session in the tab alone would leave the cookie valid, and the next
 * page would open the session again.
 *
 * @returns How to sign out, and whether a sign-out is on its way.
 */
export function useLogOut(): LogOut {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const signOut = useCallback(
    async ({ to = AFTER_LOGOUT_PATH }: LogOutParams = {}): Promise<void> => {
      /** Sends the sign-out, which the toast of a failure sends again. */
      async function attempt(): Promise<void> {
        setIsLoggingOut(true);
        try {
          await logOut();
        } catch {
          setIsLoggingOut(false);
          showToast({
            tone: 'error',
            message: AUTH_MESSAGES.serverUnreachable,
            actionLabel: AUTH_MESSAGES.retry,
            onAction: () => void attempt(),
          });
          return;
        }
        // Leave the signed-in pages first, so that none of them reads the API again once the
        // session and the cache are gone.
        await navigate({ to, replace: true });
        sessionStore.getState().closeSession();
        queryClient.clear();
        composeDraftStore.getState().clearDraft();
      }

      await attempt();
    },
    [navigate, queryClient, showToast],
  );

  return { logOut: signOut, isLoggingOut };
}
