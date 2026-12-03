import type { NETWORK_BADGE_SIZES } from './constants';

/** Size of a network badge, one of {@link NETWORK_BADGE_SIZES}. */
export type NetworkBadgeSize = (typeof NETWORK_BADGE_SIZES)[number];
