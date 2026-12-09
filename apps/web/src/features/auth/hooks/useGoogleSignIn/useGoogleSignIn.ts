import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { startGoogleSignIn } from '../../../../api/auth';
import { sessionStore } from '../../../../api/session/store';
import { followAuthorization } from '../../../../utils/navigation';
import { composeDraftStore } from '../../../compose/store/composeDraftStore';
import type { GoogleSignInError } from '../../types';
import { getGoogleStartError } from '../../utils/google';

/** Parameters of a start of the sign-in with Google. */
export interface StartGoogleSignInParams {
  /** Whether to stay signed in on this computer, from the box of the form; `false` by default. */
  remember?: boolean;
  /** Page of the app to open once signed in; the dashboard when missing. */
  returnPath?: string;
  /**
   * Address of the account that signs in again, from the session expired dialog: Google offers
   * it first, and the API opens no session on another address. The draft of the tab, which only
   * that account can open, then stays. Any account when missing.
   */
  email?: string;
}

/** What {@link useGoogleSignIn} gives to « Continuer avec Google ». */
export interface GoogleSignIn {
  /** Starts the sign-in; does nothing while one is starting. */
  start: (params?: StartGoogleSignInParams) => Promise<void>;
  /**
   * Whether the sign-in is starting: from the request until the browser leaves for Google. A page
   * of the app, as the mocks answer, ends it once opened.
   */
  isStarting: boolean;
  /** Why the last start failed, or `undefined` before a start, during one and after a success. */
  error: GoogleSignInError | undefined;
}

/**
 * Starts a sign-in with Google, from the sign-in page or from the session expired dialog: the API
 * answers the page of Google, where the browser goes; Google then sends it back to the API, which
 * opens the session and sends it on to the page asked for. With the mocks, the answer is that page
 * itself, whose session the mocks opened already: the tab forgets the session, the reads and the
 * draft it held, the draft staying when the same account signs in again (`email`), then opens the
 * page, which restores the session from the cookie. A start that fails tells why, and a new try is
 * possible at once; a second call while one runs sends nothing. Back from Google with the back
 * button, a page that the browser kept in its cache can start again. Must be rendered inside a
 * router.
 *
 * @returns How to start the sign-in, whether it is starting, and why it failed.
 */
export function useGoogleSignIn(): GoogleSignIn {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // The state changes on the next render: the ref stops a second click of the same render.
  const isStartingRef = useRef(false);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<GoogleSignInError>();

  const stopStarting = useCallback(() => {
    isStartingRef.current = false;
    setIsStarting(false);
  }, []);

  useEffect(() => {
    // The page left for Google comes back from the cache of the browser as it was: starting.
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        stopStarting();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [stopStarting]);

  const start = useCallback(
    async ({
      remember = false,
      returnPath,
      email,
    }: StartGoogleSignInParams = {}): Promise<void> => {
      if (isStartingRef.current) {
        return;
      }
      isStartingRef.current = true;
      setIsStarting(true);
      setError(undefined);
      let url: string;
      try {
        ({ authorize_url: url } = await startGoogleSignIn({
          remember,
          return_path: returnPath,
          email,
        }));
      } catch (caught) {
        setError(getGoogleStartError(caught));
        stopStarting();
        return;
      }
      // Only the account of the address can sign in again: its draft stays for it.
      const signsSameAccountIn = email !== undefined;
      followAuthorization({
        url,
        openInApp: (href) => {
          sessionStore.getState().closeSession();
          queryClient.clear();
          if (!signsSameAccountIn) {
            composeDraftStore.getState().clearDraft();
          }
          stopStarting();
          void navigate({ href, replace: true });
        },
      });
    },
    [navigate, queryClient, stopStarting],
  );

  return { start, isStarting, error };
}
