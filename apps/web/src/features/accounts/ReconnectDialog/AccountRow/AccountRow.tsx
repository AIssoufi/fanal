import { NetworkBadge } from '@fanal/ui';

import type { AccountResponse } from '../../../../api/types';
import { ConnectionStatus } from '../../ConnectionStatus/ConnectionStatus';
import type { ConnectionState } from '../../types';
import { formatRowState } from '../../utils/expiry';
import { formatAccountMeta } from '../../utils/networks';
import * as styles from './AccountRow.css';

/** Props of {@link AccountRow}. */
export interface AccountRowProps {
  /** Account to reconnect. Nothing renders without it. */
  account?: AccountResponse;
  /**
   * How its connection stands: « Expire dans 5 jours » before the renewal, « Connecté » after.
   *
   * @default { kind: 'connected' }
   */
  state?: ConnectionState;
}

/**
 * Account of the Reconnect dialog, as the mockup draws it: the badge of its network, its name
 * above its network and handle, and the state of its connection on the right.
 */
export function AccountRow({ account, state = { kind: 'connected' } }: AccountRowProps) {
  if (!account) {
    return null;
  }
  return (
    <div className={styles.row}>
      <NetworkBadge network={account.network} />
      <div className={styles.names}>
        <p className={styles.name}>{account.display_name}</p>
        <p className={styles.meta}>{formatAccountMeta(account)}</p>
      </div>
      <ConnectionStatus state={state} label={formatRowState(state)} />
    </div>
  );
}
