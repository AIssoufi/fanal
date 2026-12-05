import type { Network, StatsGranularity } from '../../api/types';

/** Figures of one period of the Stats mockup. */
export interface MockStatsPeriod {
  /** First day of the period, in ISO 8601. */
  start: string;
  /** Step of the chart. */
  granularity: StatsGranularity;
  /** Posts published during the period, one per account. */
  posts: number;
  /** Times the posts were shown during the period. */
  impressions: number;
  /** Reactions, comments and shares during the period: the sum of the bars. */
  interactions: number;
  /** Interactions of each bar, oldest first. */
  bars: readonly number[];
}

/** Share of one network in the figures of the Stats mockup. */
export interface MockNetworkShare {
  /** The network. */
  network: Network;
  /** Posts of the network out of the 38 of the 30 days of the mockup. */
  posts: number;
  /** Share of the impressions, from 0 to 1. */
  impressions: number;
  /** Share of the interactions, from 0 to 1. */
  interactions: number;
}
