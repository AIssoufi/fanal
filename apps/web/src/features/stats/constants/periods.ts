import type { StatsPeriod } from '../../../api/types';
import type { StatsPeriodOption } from '../types';

/** Periods of the Stats screen, in the order of its buttons. */
export const STATS_PERIODS: readonly StatsPeriodOption[] = [
  {
    value: '7d',
    label: '7 jours',
    longLabel: '7 derniers jours',
    unit: 'Par jour',
    weekPrefix: 'Sem. ',
  },
  {
    value: '30d',
    label: '30 jours',
    longLabel: '30 derniers jours',
    unit: 'Par semaine',
    weekPrefix: 'Sem. ',
  },
  {
    value: '90d',
    label: '3 mois',
    longLabel: '3 derniers mois',
    unit: 'Par semaine',
    weekPrefix: 'S',
  },
];

/** Period of the screen when it opens, as in the mockup. */
export const DEFAULT_STATS_PERIOD: StatsPeriod = '30d';
