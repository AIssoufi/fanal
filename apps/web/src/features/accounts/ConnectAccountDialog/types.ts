import type { CONNECT_STEPS } from './constants';

/** Step of the ConnectAccount dialog before the browser leaves for the network. */
export type ConnectStep = (typeof CONNECT_STEPS)[number];
