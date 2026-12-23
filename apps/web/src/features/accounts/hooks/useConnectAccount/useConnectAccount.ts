import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCallback, useState } from 'react';

import { connectAccount, reconnectAccount } from '../../../../api/accounts';
import { ACCOUNTS_QUERY_KEY } from '../../../../api/constants';
import type { AuthorizationResponse, Network } from '../../../../api/types';
import { useDemoLockToast } from '../../../../hooks/useDemoLockToast/useDemoLockToast';
import { useToast } from '../../../../hooks/useToast/useToast';
import { ACCOUNTS_TEXTS, FAILURE_MESSAGES, RECONNECT_TEXTS } from '../../constants/texts';
import { followAuthorization } from '../../../../utils/navigation';

/** Parameters of {@link useConnectAccount}. */
export interface UseConnectAccountParams {
  /** Called when the demo refuses the connection, to close the dialog: a toast tells why. */
  onLocked?: () => void;
}

/** What {@link useConnectAccount} gives to the ConnectAccount and Reconnect dialogs. */
export interface AccountConnection {
  /**
   * Whether a connection is on its way: from the request until the browser leaves for the
   * network, to disable the button that starts it. An address of the app, as the mocks answer,
   * ends it once opened.
   */
  isConnecting: boolean;
  /** Starts connecting an account of a network. */
  connect: (network: Network) => Promise<void>;
  /** Starts renewing the token of an account of the workspace, by its id. */
  reconnect: (accountId: string) => Promise<void>;
}

/** Parameters of the start of an authorization, inside {@link useConnectAccount}. */
interface AuthorizeParams {
  /** Asks the API for the address of the authorization page of the network. */
  request: () => Promise<AuthorizationResponse>;
  /** Message of the toast when the API refuses. */
  refusal: string;
}

/**
 * Starts connecting an account of a network, or reconnecting an account of the workspace: the API
 * answers the address of the authorization page of the network, where the browser goes; the
 * network then sends it back to `/comptes`. The accounts are read again on the way, for the
 * mocks, whose network answers without a reload. When the API cannot be reached, an error toast
 * offers to try again; when it refuses, as for a member who is no longer an admin, a toast tells
 * that the account could not be connected, or reconnected. The refusal of the demo shows its
 * sentence in an error toast, once `onLocked` closed the dialog. Must be rendered inside a router.
 *
 * @param params What to do when the demo refuses the connection.
 * @returns Whether a connection is on its way, and how to start one.
 */
export function useConnectAccount({ onLocked }: UseConnectAccountParams = {}): AccountConnection {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const showDemoLock = useDemoLockToast();
  const [isConnecting, setIsConnecting] = useState(false);

  const authorize = useCallback(
    async function start({ request, refusal }: AuthorizeParams): Promise<void> {
      setIsConnecting(true);
      let url: string | undefined;
      let failure: unknown;
      try {
        ({ authorize_url: url } = await request());
      } catch (error) {
        failure = error;
      }
      if (url !== undefined) {
        void queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
        followAuthorization({
          url,
          openInApp: (href) => {
            setIsConnecting(false);
            void navigate({ href });
          },
        });
        return;
      }
      setIsConnecting(false);
      if (showDemoLock(failure)) {
        onLocked?.();
        return;
      }
      const isUnreachable = failure instanceof TypeError;
      if (isUnreachable) {
        showToast({
          tone: 'error',
          message: ACCOUNTS_TEXTS.failed,
          actionLabel: ACCOUNTS_TEXTS.retry,
          onAction: () => {
            void start({ request, refusal });
          },
        });
        return;
      }
      showToast({ message: refusal });
    },
    [navigate, onLocked, queryClient, showDemoLock, showToast],
  );

  const connect = useCallback(
    (network: Network) =>
      authorize({ request: () => connectAccount(network), refusal: FAILURE_MESSAGES.erreur }),
    [authorize],
  );

  const reconnect = useCallback(
    (accountId: string) =>
      authorize({ request: () => reconnectAccount(accountId), refusal: RECONNECT_TEXTS.failed }),
    [authorize],
  );

  return { isConnecting, connect, reconnect };
}
