import { getUniqueNetworks, type Network, NetworkBadge, NETWORKS } from '@fanal/ui';

import * as styles from './NetworkList.css';

/** Props of {@link NetworkList}. */
export interface NetworkListProps {
  /** Networks of a post, in their order; nothing renders without a known one. */
  networks?: readonly Network[];
  /** Class added to the list, to place it. */
  className?: string;
}

/**
 * Networks of a post, each its badge and its name in a pill on the ground color, as the
 * CalendarWeek and Review mockups show them. A network named twice shows once, and an unknown one
 * is left out.
 */
export function NetworkList({ networks = [], className }: NetworkListProps) {
  const known = getUniqueNetworks(networks);
  if (known.length === 0) {
    return null;
  }
  return (
    <ul className={className ? `${styles.list} ${className}` : styles.list}>
      {known.map((network) => (
        <li key={network} className={styles.network}>
          <NetworkBadge network={network} size="sm" />
          {NETWORKS[network].name}
        </li>
      ))}
    </ul>
  );
}
