import { Banner } from '@fanal/ui';

import * as styles from './ConnectionBanner.css';
import { OFFLINE_MESSAGE, RECONNECTED_MESSAGE } from './constants';
import { useConnectionState } from './hooks/useConnectionState/useConnectionState';

/**
 * Banner of the network, above the page: the lost connection while the browser is offline, then
 * a short notice once it is back. It shows nothing while the network is there. Its "Réessayer"
 * action and the count of the changes sent come with the data layer (T04c).
 */
export function ConnectionBanner() {
  const state = useConnectionState();

  if (state === 'offline') {
    return (
      <Banner tone="notice" icon="wifiOff" message={OFFLINE_MESSAGE} className={styles.banner} />
    );
  }
  if (state === 'reconnected') {
    return (
      <Banner tone="success" icon="check" message={RECONNECTED_MESSAGE} className={styles.banner} />
    );
  }
  return null;
}
