import { isNetwork, NETWORKS } from '@fanal/ui';

import type { AccountResponse } from '../../../api/types';
import { META_SEPARATOR, SIMULATED_TEXTS } from '../constants/texts';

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
 * Tells that the connection to a network is simulated, in the ConnectAccount and Reconnect dialogs.
 *
 * @param network Network of the account.
 * @returns Such as « La connexion à LinkedIn est simulée : rien n’est envoyé au réseau… », or « La
 *   connexion est simulée : … » for an unknown network.
 */
export function formatSimulatedNotice(network?: string): string {
  const name = networkNameOf(network);
  const target = name ? [SIMULATED_TEXTS.to, name] : [];
  return [SIMULATED_TEXTS.start, ...target, SIMULATED_TEXTS.end].join(' ');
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
