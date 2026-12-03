/**
 * State of the connection that the banner shows: `online` shows nothing, `offline` the lost
 * connection, `reconnected` the network that just came back.
 */
export type ConnectionState = 'online' | 'offline' | 'reconnected';

/** What the connection banner shows. */
export interface ConnectionStatus {
  /** State of the connection. */
  state: ConnectionState;
  /** Changes made offline that the API saved since the network came back; 0 otherwise. */
  syncedChangeCount: number;
}
