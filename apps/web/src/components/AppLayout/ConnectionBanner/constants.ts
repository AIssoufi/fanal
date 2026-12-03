/** Message of the lost connection banner, from the SystemFeedback mockup. */
export const OFFLINE_MESSAGE =
  'Connexion perdue. Vos modifications restent sur cet appareil et partiront au retour du réseau.';

/**
 * Message of the banner shown when the network comes back. The mockup adds how many changes were
 * sent ("2 modifications synchronisées."), which the data layer of T04c will count.
 */
export const RECONNECTED_MESSAGE = 'De nouveau en ligne.';

/** How long the "back online" banner stays, as long as a confirmation toast. */
export const RECONNECTED_NOTICE_DURATION_MS = 5000;
