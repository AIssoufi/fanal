import type { StatsPeriod } from '../../api/types';
import { DEFAULT_STATS_PERIOD } from '../../features/stats/constants/periods';
import { STATS_PERIOD_SLUGS } from '../constants';
import type { StatsPeriodSlug, StatsSearch } from '../types';

/** Periods of the API, each with its slug in the address. */
const PERIOD_ENTRIES = Object.entries(STATS_PERIOD_SLUGS) as [StatsPeriod, StatsPeriodSlug][];

/**
 * Tells whether a value is a period of the Stats screen as the address writes it.
 *
 * @param value Value of `?periode=`.
 * @returns Whether it is `7j`, `30j` or `90j`.
 */
function isStatsPeriodSlug(value: unknown): value is StatsPeriodSlug {
  return PERIOD_ENTRIES.some(([, slug]) => slug === value);
}

/**
 * Reads the search parameters of the Stats screen from the address: `?periode=7j`, `30j` or `90j`
 * shows the figures of that period. Anything else is left out, for the 30 days.
 *
 * @param search Search parameters of the address, as the router parses them.
 * @returns The period, left out when missing or unknown.
 * @example parseStatsSearch({ periode: '7j' }) // { periode: '7j' }
 */
export function parseStatsSearch(search: Record<string, unknown>): StatsSearch {
  const { periode } = search;
  return isStatsPeriodSlug(periode) ? { periode } : {};
}

/**
 * Gives the period of the API that the address of the Stats screen asks for.
 *
 * @param search Search parameters of the screen, as {@link parseStatsSearch} reads them.
 * @returns The period, 30 days without one.
 * @example toStatsPeriod({ periode: '90j' }) // '90d'
 */
export function toStatsPeriod({ periode }: StatsSearch): StatsPeriod {
  return PERIOD_ENTRIES.find(([, slug]) => slug === periode)?.[0] ?? DEFAULT_STATS_PERIOD;
}

/**
 * Writes a period of the Stats screen in its address.
 *
 * @param period Period of the API that the user picked.
 * @returns The search parameters that keep it, `?periode=30j` for the 30 days.
 * @example toStatsSearch('7d') // { periode: '7j' }
 */
export function toStatsSearch(period: StatsPeriod): StatsSearch {
  return { periode: STATS_PERIOD_SLUGS[period] };
}
