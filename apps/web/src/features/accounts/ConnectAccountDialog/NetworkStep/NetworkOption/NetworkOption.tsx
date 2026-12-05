import { isNetwork, NetworkBadge, NETWORKS } from '@fanal/ui';

import type { Network } from '../../../../../api/types';
import { NETWORK_KINDS } from '../../../constants/texts';
import * as styles from './NetworkOption.css';

/** Props of {@link NetworkOption}. */
export interface NetworkOptionProps {
  /** Network of the option. Nothing renders for a missing or unknown one. */
  network?: string;
  /**
   * Whether the network is the one picked: the button is then pressed.
   *
   * @default false
   */
  pressed?: boolean;
  /** Called when the user picks the network. */
  onSelect?: (network: Network) => void;
}

/**
 * Button of a network in the choice of the ConnectAccount mockup: its badge, its name and the
 * kind of account that Fanal connects there, such as « Chaîne » for YouTube. A toggle button: the
 * one picked is pressed. Its whole text names it, as voice control reads it; the space between
 * the network and the kind keeps them apart in that name.
 */
export function NetworkOption({ network, pressed = false, onSelect }: NetworkOptionProps) {
  if (!isNetwork(network)) {
    return null;
  }

  return (
    <button
      type="button"
      className={styles.option}
      aria-pressed={pressed}
      onClick={() => onSelect?.(network)}
    >
      <NetworkBadge network={network} />
      <span className={styles.text}>
        <span className={styles.name}>{NETWORKS[network].name}</span>{' '}
        <span className={styles.kind}>{NETWORK_KINDS[network]}</span>
      </span>
    </button>
  );
}
