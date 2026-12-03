import { useEffect, useState } from 'react';

import { useOnlineStatus } from '../../../../../hooks/useOnlineStatus/useOnlineStatus';
import { OFFLINE_STATUS, ONLINE_STATUS, RECONNECTED_NOTICE_DURATION_MS } from '../../constants';
import type { ConnectionStatus } from '../../types';
import { useOfflineChanges } from '../useOfflineChanges/useOfflineChanges';

/**
 * Follows the network for the connection banner: offline while there is none, then
 * "reconnected" once it comes back, with the count of the changes made offline that the API
 * saved. The notice lasts until those changes are sent, then {@link RECONNECTED_NOTICE_DURATION_MS}
 * more, and the count starts again from zero.
 *
 * @returns The state to show and the count of the changes sent.
 */
export function useConnectionState(): ConnectionStatus {
  const isOnline = useOnlineStatus();
  const { pendingCount, syncedCount, resetSyncedCount } = useOfflineChanges();
  const [previousIsOnline, setPreviousIsOnline] = useState(isOnline);
  const [hasJustReconnected, setHasJustReconnected] = useState(false);

  // Adjusts the state while rendering when the network changes, as React advises over an effect.
  if (previousIsOnline !== isOnline) {
    setPreviousIsOnline(isOnline);
    setHasJustReconnected(isOnline);
  }

  const isSendingOfflineChanges = pendingCount > 0;
  const isNoticeCountingDown = hasJustReconnected && !isSendingOfflineChanges;
  useEffect(() => {
    if (!isNoticeCountingDown) {
      return undefined;
    }
    const timer = setTimeout(() => {
      setHasJustReconnected(false);
    }, RECONNECTED_NOTICE_DURATION_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [isNoticeCountingDown]);

  // Changes saved outside a notice, or already told, are not counted in the next one.
  const hasSyncedChangesToForget = !hasJustReconnected && syncedCount > 0;
  useEffect(() => {
    if (hasSyncedChangesToForget) {
      resetSyncedCount();
    }
  }, [hasSyncedChangesToForget, resetSyncedCount]);

  if (!isOnline) {
    return OFFLINE_STATUS;
  }
  if (!hasJustReconnected) {
    return ONLINE_STATUS;
  }
  return { state: 'reconnected', syncedChangeCount: syncedCount };
}
