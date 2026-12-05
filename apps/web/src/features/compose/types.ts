import type { Network } from '../../api/types';

/**
 * Signatures of the chosen accounts, by network: the text of the post goes out with the signature
 * of each account, and must fit the limit of its network with each one.
 */
export type NetworkSignatures = Partial<Readonly<Record<Network, readonly string[]>>>;
