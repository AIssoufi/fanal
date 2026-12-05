import { isNetwork, NETWORKS, NetworkBadge } from '@fanal/ui';

import type { NetworkStatsResponse } from '../../../../api/types';
import { STATS_TEXTS } from '../../constants/texts';
import { formatInteractionCount, formatRate } from '../../utils/figures';
import { sortNetworkRows } from '../../utils/networks';
import * as styles from './NetworkList.css';

/** Props of {@link NetworkList}. */
export interface NetworkListProps {
  /** Rows of the API, one per network. Without rows, the card says so. */
  rows?: readonly NetworkStatsResponse[];
}

/**
 * The networks of the period on a phone, from the MobileStats mockup, in place of the table: each
 * one with its badge, its name, its interactions and its rate, in the order of the mockup. A
 * network that the app does not know shows its code without badge.
 */
export function NetworkList({ rows = [] }: NetworkListProps) {
  if (rows.length === 0) {
    return <p className={styles.empty}>{STATS_TEXTS.noNetwork}</p>;
  }
  return (
    <ul aria-label={STATS_TEXTS.networks} className={styles.list}>
      {sortNetworkRows(rows).map((row) => (
        <li key={row.network} className={styles.item}>
          <NetworkBadge network={row.network} />
          <span className={styles.text}>
            <span className={styles.name}>
              {isNetwork(row.network) ? NETWORKS[row.network].name : row.network}
            </span>
            <span className={styles.interactions}>{formatInteractionCount(row.interactions)}</span>
          </span>
          <span className={styles.rate}>
            {formatRate({ interactions: row.interactions, impressions: row.impressions })}
          </span>
        </li>
      ))}
    </ul>
  );
}
