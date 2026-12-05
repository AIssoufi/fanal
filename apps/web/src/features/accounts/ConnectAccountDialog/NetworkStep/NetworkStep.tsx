import { NETWORK_IDS } from '@fanal/ui';

import type { Network } from '../../../../api/types';
import { formatChooseNetwork } from '../utils';
import * as styles from './NetworkStep.css';
import { NetworkOption } from './NetworkOption/NetworkOption';

/** Props of {@link NetworkStep}. */
export interface NetworkStepProps {
  /** Name of the workspace that the account joins, in the sentence above the networks. */
  workspaceName?: string;
  /** Network picked, whose option is pressed. */
  network?: Network;
  /** Called when the user picks a network. */
  onSelect?: (network: Network) => void;
}

/**
 * First step of the ConnectAccount mockup: the networks that Fanal publishes to, in the order of
 * the design system, each with the kind of account it connects. One of them is picked at a time.
 */
export function NetworkStep({ workspaceName, network, onSelect }: NetworkStepProps) {
  return (
    <div className={styles.step}>
      <p className={styles.intro}>{formatChooseNetwork(workspaceName)}</p>
      <ul className={styles.options}>
        {NETWORK_IDS.map((id) => (
          <li key={id}>
            <NetworkOption network={id} pressed={id === network} onSelect={onSelect} />
          </li>
        ))}
      </ul>
    </div>
  );
}
