import { Banner } from '@fanal/ui';
import { useQueryClient } from '@tanstack/react-query';

import { reconnectIfApiAnswers } from '../../../api/network';
import * as styles from './ConnectionBanner.css';
import { OFFLINE_MESSAGE, RETRY_LABEL } from './constants';
import { useConnectionState } from './hooks/useConnectionState/useConnectionState';
import { getReconnectedMessage } from './utils';

/**
 * Banner of the network, above the page: the lost connection while the app is offline, then a
 * short notice once it is back, with the count of the changes made offline and sent since. It
 * shows nothing while the network is there. Its "Réessayer" action asks the API whether it
 * answers: when it does, the paused reads and changes leave at once; otherwise the banner stays.
 * It needs a query client (`QueryClientProvider`).
 */
export function ConnectionBanner() {
  const queryClient = useQueryClient();
  const { state, syncedChangeCount } = useConnectionState();

  if (state === 'offline') {
    return (
      <Banner
        tone="notice"
        icon="wifiOff"
        message={OFFLINE_MESSAGE}
        actionLabel={RETRY_LABEL}
        onAction={() => {
          void reconnectIfApiAnswers(queryClient);
        }}
        className={styles.banner}
      />
    );
  }
  if (state === 'reconnected') {
    return (
      <Banner
        tone="success"
        icon="check"
        message={getReconnectedMessage(syncedChangeCount)}
        className={styles.banner}
      />
    );
  }
  return null;
}
