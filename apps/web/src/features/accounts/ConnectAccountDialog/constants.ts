/**
 * Steps of the ConnectAccount dialog before the browser leaves for the network: the choice of the
 * network, then what Fanal may do. The mockup's third step, the choice of the pages, waits for
 * the networks that grant several accounts at once.
 */
export const CONNECT_STEPS = ['network', 'authorize'] as const;
