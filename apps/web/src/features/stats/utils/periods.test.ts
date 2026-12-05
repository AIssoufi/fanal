import { describe, expect, it } from 'vitest';

import type { StatsPeriod } from '../../../api/types';
import { getStatsPeriodOption } from './periods';

describe('getStatsPeriodOption', () => {
  it('finds the texts of each period', () => {
    expect(getStatsPeriodOption('7d')).toMatchObject({ label: '7 jours', unit: 'Par jour' });
    expect(getStatsPeriodOption('30d')).toMatchObject({
      longLabel: '30 derniers jours',
      weekPrefix: 'Sem. ',
    });
    expect(getStatsPeriodOption('90d')).toMatchObject({ label: '3 mois', weekPrefix: 'S' });
  });

  it.each([undefined, '1y' as StatsPeriod])('falls back on 30 days for %s', (period) => {
    expect(getStatsPeriodOption(period).value).toBe('30d');
  });
});
