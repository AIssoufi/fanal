import { Card, isNetwork, NETWORKS, NetworkBadge } from '@fanal/ui';

import type { NetworkStatsResponse } from '../../../../api/types';
import { STATS_TEXTS } from '../../constants/texts';
import { formatCount, formatRate } from '../../utils/figures';
import { sortNetworkRows } from '../../utils/networks';
import * as styles from './NetworkTable.css';

/** Props of {@link NetworkTable}. */
export interface NetworkTableProps {
  /** Rows of the API, one per network. Without rows, the card says so. */
  rows?: readonly NetworkStatsResponse[];
}

/**
 * Card of the figures of each network over the period, from the Stats mockup: posts, impressions,
 * interactions and interaction rate, in the order of the mockup. The table scrolls sideways on a
 * narrow screen. A network that the app does not know shows its code without badge.
 */
export function NetworkTable({ rows = [] }: NetworkTableProps) {
  return (
    <Card title={STATS_TEXTS.networks}>
      {rows.length === 0 ? (
        <p className={styles.empty}>{STATS_TEXTS.noNetwork}</p>
      ) : (
        <div className={styles.scroller}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col" className={styles.columnHeader}>
                  {STATS_TEXTS.network}
                </th>
                <th scope="col" className={styles.columnHeader}>
                  {STATS_TEXTS.posts}
                </th>
                <th scope="col" className={styles.columnHeader}>
                  {STATS_TEXTS.impressions}
                </th>
                <th scope="col" className={styles.columnHeader}>
                  {STATS_TEXTS.interactions}
                </th>
                <th scope="col" className={styles.columnHeader}>
                  {STATS_TEXTS.rate}
                </th>
              </tr>
            </thead>
            <tbody>
              {sortNetworkRows(rows).map((row) => (
                <tr key={row.network} className={styles.row}>
                  <th scope="row" className={styles.rowHeader}>
                    <span className={styles.network}>
                      <NetworkBadge network={row.network} size="sm" />
                      {isNetwork(row.network) ? NETWORKS[row.network].name : row.network}
                    </span>
                  </th>
                  <td className={styles.cell}>{formatCount(row.posts)}</td>
                  <td className={styles.cell}>{formatCount(row.impressions)}</td>
                  <td className={styles.cell}>{formatCount(row.interactions)}</td>
                  <td className={styles.cell}>
                    {formatRate({ interactions: row.interactions, impressions: row.impressions })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
