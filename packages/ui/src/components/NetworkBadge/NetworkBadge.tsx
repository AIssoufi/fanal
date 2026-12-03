import { type Network, NETWORKS } from '../../constants/networks';
import { joinClassNames } from '../../utils/classNames';
import { isNetwork } from '../../utils/networks';
import { networkBadgeRecipe } from './NetworkBadge.css';
import type { NetworkBadgeSize } from './types';

/** Props of {@link NetworkBadge}. */
export interface NetworkBadgeProps {
  /** Network to show. An unknown value, such as a new network from the API, renders nothing. */
  network?: Network;
  /**
   * Size of the badge. An unknown value renders the medium size.
   *
   * @default 'md'
   */
  size?: NetworkBadgeSize;
  /**
   * Names the network on the badge itself, for assistive technologies and as a tooltip. Use it
   * only when the network name cannot be written next to the badge, as in the calendar.
   *
   * @default false
   */
  labelled?: boolean;
  /** Class added to the badge, to place it. */
  className?: string;
}

/**
 * Rounded square that identifies a social network by an abbreviation on its color, in place of
 * the official logo. Decorative by default: write the network name next to it, or set
 * `labelled` when there is no room for it.
 */
export function NetworkBadge({
  network,
  size = 'md',
  labelled = false,
  className,
}: NetworkBadgeProps) {
  if (!isNetwork(network)) {
    return null;
  }
  const { name, abbreviation } = NETWORKS[network];
  const badgeClassName = joinClassNames([networkBadgeRecipe({ size, network }), className]);

  if (labelled) {
    return (
      <span className={badgeClassName} role="img" aria-label={name} title={name}>
        {abbreviation}
      </span>
    );
  }
  return (
    <span className={badgeClassName} aria-hidden="true">
      {abbreviation}
    </span>
  );
}
