import type { ConnectionStatus } from './types';

/** Message of the lost connection banner, from the SystemFeedback mockup. */
export const OFFLINE_MESSAGE =
  'Connexion perdue. Vos modifications restent sur cet appareil et partiront au retour du réseau.';

/** Action of the lost connection banner, which checks whether the API answers again. */
export const RETRY_LABEL = 'Réessayer';

/**
 * Message of the banner shown when the network comes back. The count of the changes sent follows
 * it, as in the mockup: "De nouveau en ligne. 2 modifications synchronisées."
 */
export const RECONNECTED_MESSAGE = 'De nouveau en ligne.';

/** Words after one change sent: absent from the mockup, which shows the plural only. */
export const SYNCED_CHANGE_SINGULAR = 'modification synchronisée';

/** Words after several changes sent, from the SystemFeedback mockup. */
export const SYNCED_CHANGES_PLURAL = 'modifications synchronisées';

/**
 * How long the "back online" banner stays once the changes made offline are sent, as long as a
 * confirmation toast.
 */
export const RECONNECTED_NOTICE_DURATION_MS = 5000;

/** Status while the network is there and nothing is to tell. */
export const ONLINE_STATUS: ConnectionStatus = { state: 'online', syncedChangeCount: 0 };

/** Status while the network is away. */
export const OFFLINE_STATUS: ConnectionStatus = { state: 'offline', syncedChangeCount: 0 };
