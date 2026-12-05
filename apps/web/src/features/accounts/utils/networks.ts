import { isNetwork, NETWORKS } from '@fanal/ui';

import type { AccountResponse } from '../../../api/types';
import { CONNECT_TEXTS, META_SEPARATOR } from '../constants/texts';

/**
 * Gives the name of a network, as the design system writes it.
 *
 * @param network Network of an account, possibly one that this version of the app does not know.
 * @returns Such as « TikTok », or `undefined` for an unknown network.
 * @example networkNameOf('linkedin') // 'LinkedIn'
 */
export function networkNameOf(network?: string): string | undefined {
  return isNetwork(network) ? NETWORKS[network].name : undefined;
}

/**
 * Names the button that sends the browser to the network, in the ConnectAccount and Reconnect
 * dialogs.
 *
 * @param network Network of the account.
 * @returns Such as « Continuer vers LinkedIn », or « Continuer » for an unknown network.
 */
export function formatContinueTo(network?: string): string {
  const name = networkNameOf(network);
  return name ? `${CONNECT_TEXTS.continueTo} ${name}` : CONNECT_TEXTS.next;
}

/**
 * Names the network and the handle of an account, under its name.
 *
 * @param account Account of the workspace.
 * @returns Such as « TikTok · @lumen.atelier », the handle alone for an unknown network, or
 *   empty without an account.
 */
export function formatAccountMeta(account?: Pick<AccountResponse, 'network' | 'handle'>): string {
  if (!account) {
    return '';
  }
  return [networkNameOf(account.network), account.handle].filter(Boolean).join(META_SEPARATOR);
}
