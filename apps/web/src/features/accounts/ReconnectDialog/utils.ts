import { RECONNECT_TEXTS } from '../constants/texts';
import type { ConnectionState } from '../types';
import { formatExpiryDelay } from '../utils/expiry';
import { networkNameOf } from '../utils/networks';

/** Parameters of {@link formatReconnectTitle}. */
export interface FormatReconnectTitleParams {
  /** Network of the account to reconnect. */
  network?: string;
  /**
   * Whether the network sent the browser back with the account renewed.
   *
   * @default false
   */
  isDone?: boolean;
}

/**
 * Titles the Reconnect dialog.
 *
 * @param params The network of the account and whether it is renewed.
 * @returns « Reconnecter TikTok », « Reconnecter le compte » for an unknown network, or « Compte
 *   reconnecté » once renewed.
 */
export function formatReconnectTitle({
  network,
  isDone = false,
}: FormatReconnectTitleParams): string {
  if (isDone) {
    return RECONNECT_TEXTS.doneTitle;
  }
  const name = networkNameOf(network);
  return name ? `${RECONNECT_TEXTS.title} ${name}` : RECONNECT_TEXTS.titleAlone;
}

/** Parameters of {@link formatRenewalNotice}. */
export interface FormatRenewalNoticeParams {
  /** Network of the account to reconnect. */
  network?: string;
  /**
   * How the connection of the account stands.
   *
   * @default { kind: 'connected' }
   */
  state?: ConnectionState;
}

/**
 * Explains why the network asks to renew the connection, and when it stops.
 *
 * @param params The network of the account and how its connection stands.
 * @returns Such as « Par sécurité, TikTok demande de renouveler régulièrement l’autorisation
 *   donnée à Fanal. Sans renouvellement, la connexion s’arrêtera dans 5 jours. »; once expired,
 *   that it stopped; for an account still connected, the first sentence alone.
 */
export function formatRenewalNotice({
  network,
  state = { kind: 'connected' },
}: FormatRenewalNoticeParams): string {
  const name = networkNameOf(network) ?? RECONNECT_TEXTS.theNetwork;
  const reason = `${RECONNECT_TEXTS.securityStart} ${name} ${RECONNECT_TEXTS.securityEnd}`;
  if (state.kind === 'expiring') {
    return `${reason} ${RECONNECT_TEXTS.stopsWithout} ${formatExpiryDelay(state.days)}.`;
  }
  return state.kind === 'expired' ? `${reason} ${RECONNECT_TEXTS.stopped}` : reason;
}
