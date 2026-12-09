import { useRouterState } from '@tanstack/react-router';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

import type { ExpiredSession } from '../../../../../api/session/types';
import { useGoogleSignIn } from '../../../hooks/useGoogleSignIn/useGoogleSignIn';
import type { GoogleSignInError } from '../../../types';

/** Parameters of {@link useGoogleReconnect}. */
export interface UseGoogleReconnectParams {
  /**
   * Session that expired, whose account has no password and signs in again with Google; nothing
   * while the dialog is closed or asks for a password.
   */
  expiredSession?: ExpiredSession | null;
}

/** What a submit event gives the start: a way to keep the browser from sending the form. */
export interface CancellableEvent {
  /** Keeps the browser from sending the form itself. */
  preventDefault: () => void;
}

/** What {@link useGoogleReconnect} gives to the session expired dialog. */
export interface GoogleReconnect {
  /**
   * Starts the sign-in with Google of the account of the expired session, back to the page on
   * screen; cancels the submit event it is given. Does nothing without an expired session.
   */
  start: (event?: CancellableEvent) => void;
  /** Whether the sign-in is starting, until the browser leaves for Google. */
  isStarting: boolean;
  /** Why the last start for this expired session failed, or `undefined`. */
  error: GoogleSignInError | undefined;
  /** Reference to give « Continuer avec Google », which takes the focus as the dialog opens. */
  buttonRef: RefObject<HTMLButtonElement | null>;
}

/**
 * Sign-in with Google of the session expired dialog, for an account without a password, as the
 * decision of 9 December 2026 on #147 asks: it sends the address of the account, so that Google
 * offers it first and the API opens no session on another, the choice to stay signed in of the
 * expired session, and the page on screen, path, search and anchor, which Google brings the user
 * back to. Each time such a session expires, « Continuer avec Google » takes the focus, and the
 * failure of an earlier start no longer shows. Must be rendered inside a router and a data layer.
 *
 * @param params The session that expired.
 * @returns How to start, whether it is starting, why it failed, and the reference of the button.
 */
export function useGoogleReconnect({
  expiredSession = null,
}: UseGoogleReconnectParams = {}): GoogleReconnect {
  const currentPage = useRouterState({ select: (state) => state.location.href });
  const { start: startSignIn, isStarting, error } = useGoogleSignIn();
  const buttonRef = useRef<HTMLButtonElement>(null);
  // The failure of a start belongs to the session it started for, not to a later one.
  const [startedSession, setStartedSession] = useState<ExpiredSession | null>(null);

  useEffect(() => {
    if (expiredSession) {
      buttonRef.current?.focus();
    }
  }, [expiredSession]);

  const start = useCallback(
    (event?: CancellableEvent) => {
      event?.preventDefault();
      if (!expiredSession) {
        return;
      }
      setStartedSession(expiredSession);
      void startSignIn({
        remember: expiredSession.remember,
        returnPath: currentPage,
        email: expiredSession.user.email,
      });
    },
    [expiredSession, currentPage, startSignIn],
  );

  const isFailureOfThisSession = expiredSession !== null && startedSession === expiredSession;
  return { start, isStarting, error: isFailureOfThisSession ? error : undefined, buttonRef };
}
