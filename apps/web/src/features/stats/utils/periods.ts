import type { StatsPeriod } from '../../../api/types';
import { DEFAULT_STATS_PERIOD, STATS_PERIODS } from '../constants/periods';
import type { StatsPeriodOption } from '../types';

/**
 * Finds the texts of a period.
 *
 * @param period Period of the screen, possibly unknown.
 * @returns Its option, or that of 30 days for an unknown period.
 */
export function getStatsPeriodOption(period: StatsPeriod | undefined): StatsPeriodOption {
  const option =
    STATS_PERIODS.find(({ value }) => value === period) ??
    STATS_PERIODS.find(({ value }) => value === DEFAULT_STATS_PERIOD);
  if (!option) {
    throw new Error('The default period of the Stats screen is missing from its periods.');
  }
  return option;
}
