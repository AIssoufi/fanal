import { useNavigate } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';

import { useToast } from '../../../../hooks/useToast/useToast';
import type { ConnectionFailure } from '../../../../router/types';
import { FAILURE_MESSAGES } from '../../constants/texts';

/**
 * Tells why a connection failed when the network sends the browser back with `?echec=<reason>`:
 * a toast shows the reason once, and the address of the page drops the parameter, so that a
 * reload or the back button does not show it again. Must be rendered inside a router and the
 * toasts.
 *
 * @param failure Reason in the address of the accounts page, when the connection failed.
 */
export function useFailedConnectionToast(failure?: ConnectionFailure): void {
  const navigate = useNavigate();
  const { showToast } = useToast();
  // The effect runs twice in development: the reason must show once.
  const shownRef = useRef<ConnectionFailure | undefined>(undefined);

  useEffect(() => {
    if (failure === undefined) {
      shownRef.current = undefined;
      return;
    }
    if (shownRef.current === failure) {
      return;
    }
    shownRef.current = failure;
    showToast({ message: FAILURE_MESSAGES[failure] });
    void navigate({ to: '/comptes', search: {}, replace: true });
  }, [failure, navigate, showToast]);
}
