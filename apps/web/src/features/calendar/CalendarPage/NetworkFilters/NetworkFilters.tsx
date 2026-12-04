import { type Network, NETWORK_IDS, NETWORKS, NetworkBadge } from '@fanal/ui';
import { useId } from 'react';

import { CALENDAR_TEXTS } from '../../constants/texts';
import * as styles from './NetworkFilters.css';

/** Props of {@link NetworkFilters}. */
export interface NetworkFiltersProps {
  /** Networks hidden from the calendar; none by default. */
  hidden?: ReadonlySet<Network>;
  /** Called with the network of the filter that the user presses. */
  onToggle?: (network: Network) => void;
}

/** Networks hidden when the page gives none. */
const NO_HIDDEN_NETWORK: ReadonlySet<Network> = new Set();

/**
 * Filters of the calendar by network, from the Calendar mockup: « Réseaux », then one toggle per
 * network of the design system, pressed while its posts show, faded once hidden.
 */
export function NetworkFilters({ hidden = NO_HIDDEN_NETWORK, onToggle }: NetworkFiltersProps) {
  const labelId = useId();
  return (
    <div role="group" aria-labelledby={labelId} className={styles.filters}>
      <span id={labelId} className={styles.label}>
        {CALENDAR_TEXTS.networks}
      </span>
      {NETWORK_IDS.map((network) => {
        const isShown = !hidden.has(network);
        return (
          <button
            key={network}
            type="button"
            aria-pressed={isShown}
            className={styles.filter}
            onClick={() => onToggle?.(network)}
          >
            <NetworkBadge
              network={network}
              size="sm"
              className={isShown ? undefined : styles.hiddenBadge}
            />
            {NETWORKS[network].name}
          </button>
        );
      })}
    </div>
  );
}
