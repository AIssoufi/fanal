import { type Network, NETWORKS } from '../../constants/networks';
import { META_SEPARATOR } from '../../constants/separators';

/** Parameters of {@link formatAccountMeta}. */
export interface FormatAccountMetaParams {
  /** Network of the account. */
  network: Network;
  /** Handle of the account, such as "@maisonlumen". A blank or non-text value is left out. */
  handle?: unknown;
}

/**
 * Writes the second line of an account chip: the network, then the handle.
 *
 * @param params The network and the handle of the account.
 * @returns "Facebook · @maisonlumen", or the network alone without a handle.
 */
export function formatAccountMeta({ network, handle }: FormatAccountMetaParams): string {
  const networkName = NETWORKS[network].name;
  const hasHandle = typeof handle === 'string' && handle.trim() !== '';
  return hasHandle ? `${networkName}${META_SEPARATOR}${handle.trim()}` : networkName;
}
