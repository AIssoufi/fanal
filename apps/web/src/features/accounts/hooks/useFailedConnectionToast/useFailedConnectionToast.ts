import { useNavigate } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';

import { useToast } from '../../../../hooks/useToast/useToast';
import type { Network } from '../../../../api/types';
import type { ConnectionFailure } from '../../../../router/types';
import { getFailureMessage } from './utils';

/** Parameters of {@link useFailedConnectionToast}. */
export interface UseFailedConnectionToastParams {
  /** Reason in the address of the accounts page, when the connection failed. */
  failure?: ConnectionFailure;
  /** Network that answered with the error, from `&reseau=`, which a refusal names. */
  network?: Network;
}

/**
 * Tells why a connection failed when the network sends the browser back with `?echec=<reason>`:
 * a toast shows the reason once, naming the network that refused, and the address of the page
 * drops the parameters, so that a reload or the back button does not show it again. Must be
 * rendered inside a router and the toasts.
 *
 * @param params The reason and the network of the failure, when the connection failed.
 */
export function useFailedConnectionToast({
  failure,
  network,
}: UseFailedConnectionToastParams = {}): void {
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
    showToast({ message: getFailureMessage({ failure, network }) });
    void navigate({ to: '/comptes', search: {}, replace: true });
  }, [failure, network, navigate, showToast]);
}
