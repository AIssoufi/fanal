import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { buildMockStats } from '../../../../mocks/stats/utils';
import { findAxeViolations } from '../../../../test/axe';
import { getStatsPeriodOption } from '../../utils/periods';
import { InteractionsChart } from './InteractionsChart';

/** Height of a bar in its `style`: the highest height times the share of the bar. */
const BAR_HEIGHT = /^calc\(var\(--[\w-]+\) \* ([\d.e-]+)\)$/u;

/**
 * Reads the share of the highest height that each bar of the chart takes, from its `style`.
 *
 * @param container Element of the chart.
 * @returns The share of each bar, in order; `NaN` for a height of another form.
 */
function barShares(container: HTMLElement): number[] {
  return Array.from(container.querySelectorAll<HTMLElement>('figure > div > div'), (bar) =>
    Number(BAR_HEIGHT.exec(bar.style.height)?.[1]),
  );
}

describe('InteractionsChart', () => {
  it('draws the weeks of 30 days, the highest bar full, with their values and labels', async () => {
    const stats = buildMockStats('30d');
    const { container } = render(
      <InteractionsChart
        bars={stats.chart}
        granularity={stats.granularity}
        period={getStatsPeriodOption('30d')}
      />,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Interactions' })).toBeInTheDocument();
    expect(screen.getByText('Par semaine')).toBeInTheDocument();
    expect(screen.getByText('·')).toHaveAttribute('aria-hidden', 'true');
    expect(
      screen.getByRole('img', {
        name: 'Interactions par semaine sur les 30 derniers jours, de 380 à 510.',
      }),
    ).toBeInTheDocument();
    const shares = barShares(container);
    expect(shares).toHaveLength(5);
    [380, 455, 510, 495, 470].forEach((value, index) => {
      expect(shares[index]).toBeCloseTo(value / 510, 6);
    });
    const barClasses = Array.from(
      container.querySelectorAll('figure > div > div'),
      (bar) => bar.className,
    );
    expect(new Set(barClasses.slice(0, -1)).size).toBe(1);
    expect(barClasses.at(-1)).not.toBe(barClasses[0]);
    for (const label of ['Sem. 45', 'Sem. 46', 'Sem. 47', 'Sem. 48', 'Sem. 49']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('draws the days of 7 days and the weeks of 3 months with their labels', () => {
    const week = buildMockStats('7d');
    const { unmount } = render(
      <InteractionsChart bars={week.chart} granularity="day" period={getStatsPeriodOption('7d')} />,
    );

    expect(screen.getByText('Par jour')).toBeInTheDocument();
    expect(
      screen.getAllByText(/^(lun|mar|mer|jeu|ven|sam|dim)\.$/u).map((day) => day.textContent),
    ).toEqual(['jeu.', 'ven.', 'sam.', 'dim.', 'lun.', 'mar.', 'mer.']);
    unmount();

    const quarter = buildMockStats('90d');
    render(
      <InteractionsChart
        bars={quarter.chart}
        granularity="week"
        period={getStatsPeriodOption('90d')}
      />,
    );

    expect(screen.getByText('S36')).toBeInTheDocument();
    expect(screen.getByText('S49')).toBeInTheDocument();
  });

  it('shows its title alone without bars, on 30 days without period', () => {
    render(<InteractionsChart />);

    expect(screen.getByRole('heading', { level: 2, name: 'Interactions' })).toBeInTheDocument();
    expect(screen.getByText('Par semaine')).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
  });
});
