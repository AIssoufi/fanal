import { Icon, isNetwork, NetworkBadge } from '@fanal/ui';
import { useId } from 'react';

import { CONNECT_TEXTS, PERMISSIONS } from '../../constants/texts';
import { formatWindowNotice } from '../utils';
import * as styles from './AuthorizeStep.css';

/** Props of {@link AuthorizeStep}. */
export interface AuthorizeStepProps {
  /** Network about to open. Nothing renders for a missing or unknown one. */
  network?: string;
}

/**
 * « Autoriser Fanal » step of the ConnectAccount mockup: the window of the network that is about
 * to open, then what Fanal may do on the account, and what it may not.
 */
export function AuthorizeStep({ network }: AuthorizeStepProps) {
  const grantedId = useId();
  const refusedId = useId();
  if (!isNetwork(network)) {
    return null;
  }

  return (
    <div className={styles.step}>
      <div className={styles.notice}>
        <NetworkBadge network={network} />
        <p className={styles.noticeText}>{formatWindowNotice(network)}</p>
      </div>
      <div className={styles.permissions}>
        <p id={grantedId} className={styles.heading}>
          {CONNECT_TEXTS.can}
        </p>
        <ul className={styles.list} aria-labelledby={grantedId}>
          {PERMISSIONS.granted.map((permission) => (
            <li key={permission} className={styles.item}>
              <Icon name="check" className={styles.mark.granted} />
              {permission}
            </li>
          ))}
        </ul>
        <p id={refusedId} className={styles.headingAfter}>
          {CONNECT_TEXTS.cannot}
        </p>
        <ul className={styles.list} aria-labelledby={refusedId}>
          {PERMISSIONS.refused.map((permission) => (
            <li key={permission} className={styles.item}>
              <Icon name="close" className={styles.mark.refused} />
              {permission}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
