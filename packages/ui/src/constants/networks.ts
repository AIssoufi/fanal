/** Social network that Fanal publishes to. */
export type Network = 'facebook' | 'linkedin' | 'youtube' | 'tiktok' | 'x';

/** How the interface names a network. */
export interface NetworkInfo {
  /** Name shown to users, next to the badge or in its title. */
  name: string;
  /** Abbreviation drawn on the badge, in place of the official logo. */
  abbreviation: string;
}

/** Name and badge abbreviation of each network, from the NetworkBadge README. */
export const NETWORKS: Readonly<Record<Network, NetworkInfo>> = {
  facebook: { name: 'Facebook', abbreviation: 'f' },
  linkedin: { name: 'LinkedIn', abbreviation: 'in' },
  youtube: { name: 'YouTube', abbreviation: 'YT' },
  tiktok: { name: 'TikTok', abbreviation: 'TT' },
  x: { name: 'X', abbreviation: 'X' },
};

/** Every network, in the order of the design system. */
export const NETWORK_IDS = Object.keys(NETWORKS) as Network[];
