/** Social network that Fanal publishes to. */
export type Network = 'facebook' | 'linkedin' | 'youtube' | 'tiktok' | 'x';

/** How the interface names a network, and the length of text it accepts. */
export interface NetworkInfo {
  /** Name shown to users, next to the badge or in its title. */
  name: string;
  /** Abbreviation drawn on the badge, in place of the official logo. */
  abbreviation: string;
  /** Most characters a post may hold on this network, from the CharCounter README. */
  characterLimit: number;
}

/** Name, badge abbreviation and character limit of each network, from the design system. */
export const NETWORKS: Readonly<Record<Network, NetworkInfo>> = {
  facebook: { name: 'Facebook', abbreviation: 'f', characterLimit: 63_206 },
  linkedin: { name: 'LinkedIn', abbreviation: 'in', characterLimit: 3000 },
  youtube: { name: 'YouTube', abbreviation: 'YT', characterLimit: 5000 },
  tiktok: { name: 'TikTok', abbreviation: 'TT', characterLimit: 2200 },
  x: { name: 'X', abbreviation: 'X', characterLimit: 280 },
};

/** Every network, in the order of the design system. */
export const NETWORK_IDS = Object.keys(NETWORKS) as Network[];
