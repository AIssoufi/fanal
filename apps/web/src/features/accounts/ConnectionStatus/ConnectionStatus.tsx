import type { ConnectionState } from '../types';
import { needsReconnection } from '../utils/expiry';
import * as styles from './ConnectionStatus.css';

/** State of an account without a known one: connected. */
const CONNECTED_STATE: ConnectionState = { kind: 'connected' };

/** Props of {@link ConnectionStatus}. */
export interface ConnectionStatusProps {
  /**
   * How the connection of the account stands, which sets the colors.
   *
   * @default { kind: 'connected' }
   */
  state?: ConnectionState;
  /** Words of the state, such as « Connecté » or « Connexion expire dans 5 jours ». Nothing renders without them. */
  label?: string;
}

/**
 * State of the connection of an account, after a dot, as the Accounts and Reconnect mockups draw
 * it: green while connected, the danger color for an account that expired or expires soon. Used
 * on the card of an account and beside its name in the Reconnect dialog.
 */
export function ConnectionStatus({ state = CONNECTED_STATE, label }: ConnectionStatusProps) {
  if (!label) {
    return null;
  }
  const tone = needsReconnection(state) ? 'expired' : 'connected';
  return (
    <p className={styles.status[tone]}>
      <span className={styles.dot[tone]} aria-hidden="true" />
      {label}
    </p>
  );
}
