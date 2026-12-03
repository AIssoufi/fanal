/**
 * State of the connection that the banner shows: `online` shows nothing, `offline` the lost
 * connection, `reconnected` the network that just came back.
 */
export type ConnectionState = 'online' | 'offline' | 'reconnected';
