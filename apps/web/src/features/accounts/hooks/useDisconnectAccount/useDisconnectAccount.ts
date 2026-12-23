import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { disconnectAccount } from '../../../../api/accounts';
import { ACCOUNTS_QUERY_KEY, POSTS_QUERY_KEY } from '../../../../api/constants';
import type { AccountListResponse, AccountResponse } from '../../../../api/types';
import { useDemoLockToast } from '../../../../hooks/useDemoLockToast/useDemoLockToast';
import { useToast } from '../../../../hooks/useToast/useToast';
import { DISCONNECT_ACCOUNT_TEXTS } from '../../constants/texts';
import { readDisconnectionFailure, removeAccount } from '../../utils/disconnection';

/** Parameters of {@link useDisconnectAccount}. */
export interface UseDisconnectAccountParams {
  /** Account to disconnect; nothing goes out without one. */
  account?: AccountResponse;
  /** Called once the account is disconnected, to leave its settings. */
  onDisconnected?: () => void;
  /** Called when the demo refuses the disconnection, to close the settings: a toast tells why. */
  onLocked?: () => void;
}

/** What {@link useDisconnectAccount} gives to the settings of an account. */
export interface DisconnectAccount {
  /** Whether the disconnection is on its way, to disable the buttons that send it. */
  isDisconnecting: boolean;
  /** Why the last disconnection failed, or `undefined` while none did. */
  error: string | undefined;
  /** Disconnects the account, once confirmed. */
  disconnect: () => Promise<void>;
}

/**
 * Disconnects an account from its settings, once « Oui, déconnecter » is pressed. Once done, the
 * account leaves the list of the accounts at once, the accounts and the posts are read again (its
 * scheduled posts went back to the drafts), a toast tells it, and `onDisconnected` leaves the
 * settings. An account disconnected already counts as done. The refusal of the demo shows in an
 * error toast, once `onLocked` closed the settings. Any other failure gives the message to show,
 * cleared when the admin tries again.
 *
 * @param params The account, and what to do once it is disconnected or the demo refused it.
 * @returns Whether it is on its way, the error of the last try, and how to disconnect.
 */
export function useDisconnectAccount({
  account,
  onDisconnected,
  onLocked,
}: UseDisconnectAccountParams = {}): DisconnectAccount {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const showDemoLock = useDemoLockToast();
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [error, setError] = useState<string>();

  const disconnect = useCallback(async (): Promise<void> => {
    if (!account) {
      return;
    }
    setIsDisconnecting(true);
    setError(undefined);
    let failure: string | undefined;
    try {
      await disconnectAccount(account.id);
    } catch (caught) {
      if (showDemoLock(caught)) {
        setIsDisconnecting(false);
        onLocked?.();
        return;
      }
      failure = readDisconnectionFailure(caught);
    }
    setIsDisconnecting(false);
    if (failure) {
      setError(failure);
      return;
    }
    queryClient.setQueryData<AccountListResponse>(ACCOUNTS_QUERY_KEY, (list) =>
      removeAccount({ list, accountId: account.id }),
    );
    void queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });
    showToast({ message: DISCONNECT_ACCOUNT_TEXTS.done });
    onDisconnected?.();
  }, [account, onDisconnected, onLocked, queryClient, showDemoLock, showToast]);

  return { isDisconnecting, error, disconnect };
}
