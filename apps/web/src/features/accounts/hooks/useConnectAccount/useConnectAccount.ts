import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCallback, useState } from 'react';

import { connectAccount } from '../../../../api/accounts';
import { ACCOUNTS_QUERY_KEY } from '../../../../api/constants';
import type { Network } from '../../../../api/types';
import { useToast } from '../../../../hooks/useToast/useToast';
import { ACCOUNTS_TEXTS, FAILURE_MESSAGES } from '../../constants/texts';
import { followAuthorization } from '../../utils/navigation';

/** What {@link useConnectAccount} gives to the ConnectAccount dialog. */
export interface AccountConnection {
  /**
   * Whether a connection is on its way: from the request until the browser leaves for the
   * network, to disable the button that starts it. An address of the app, as the mocks answer,
   * ends it once opened.
   */
  isConnecting: boolean;
  /** Starts connecting an account of a network. */
  connect: (network: Network) => Promise<void>;
}

/**
 * Starts connecting an account of a network: the API answers the address of the authorization
 * page of the network, where the browser goes; the network then sends it back to `/comptes`. The
 * accounts are read again on the way, for the mocks, whose network answers without a reload.
 * When the API cannot be reached, an error toast offers to try again; when it refuses, as for a
 * member who is no longer an admin, a toast tells that the account could not be connected.
 * Must be rendered inside a router.
 *
 * @returns Whether a connection is on its way, and how to start one.
 */
export function useConnectAccount(): AccountConnection {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [isConnecting, setIsConnecting] = useState(false);

  const connect = useCallback(
    async function start(network: Network): Promise<void> {
      setIsConnecting(true);
      let url: string | undefined;
      let isUnreachable = false;
      try {
        ({ authorize_url: url } = await connectAccount(network));
      } catch (error) {
        isUnreachable = error instanceof TypeError;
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
      if (isUnreachable) {
        showToast({
          tone: 'error',
          message: ACCOUNTS_TEXTS.failed,
          actionLabel: ACCOUNTS_TEXTS.retry,
          onAction: () => {
            void start(network);
          },
        });
        return;
      }
      showToast({ message: FAILURE_MESSAGES.erreur });
    },
    [navigate, queryClient, showToast],
  );

  return { isConnecting, connect };
}
