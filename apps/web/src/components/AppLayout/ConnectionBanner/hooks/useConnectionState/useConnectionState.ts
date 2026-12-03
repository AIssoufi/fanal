import { useEffect, useState } from 'react';

import { useOnlineStatus } from '../../../../../hooks/useOnlineStatus/useOnlineStatus';
import { RECONNECTED_NOTICE_DURATION_MS } from '../../constants';
import type { ConnectionState } from '../../types';

/**
 * Follows the network for the connection banner: offline while there is none, then
 * "reconnected" for {@link RECONNECTED_NOTICE_DURATION_MS} once it comes back, then online.
 *
 * @returns The state to show.
 */
export function useConnectionState(): ConnectionState {
  const isOnline = useOnlineStatus();
  const [previousIsOnline, setPreviousIsOnline] = useState(isOnline);
  const [hasJustReconnected, setHasJustReconnected] = useState(false);

  // Adjusts the state while rendering when the network changes, as React advises over an effect.
  if (previousIsOnline !== isOnline) {
    setPreviousIsOnline(isOnline);
    setHasJustReconnected(isOnline);
  }

  useEffect(() => {
    if (!hasJustReconnected) {
      return undefined;
    }
    const timer = setTimeout(() => {
      setHasJustReconnected(false);
    }, RECONNECTED_NOTICE_DURATION_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [hasJustReconnected]);

  if (!isOnline) {
    return 'offline';
  }
  return hasJustReconnected ? 'reconnected' : 'online';
}
