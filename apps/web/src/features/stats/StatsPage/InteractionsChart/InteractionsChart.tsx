import { Card } from '@fanal/ui';

import type { ChartBarResponse, StatsGranularity } from '../../../../api/types';
import { STATS_TEXTS } from '../../constants/texts';
import type { StatsPeriodOption } from '../../types';
import { formatBarLabel, getBarRatios, summarizeChart } from '../../utils/chart';
import { formatCount } from '../../utils/figures';
import { getStatsPeriodOption } from '../../utils/periods';
import * as styles from './InteractionsChart.css';

/** Props of {@link InteractionsChart}. */
export interface InteractionsChartProps {
  /** Bars of the API, oldest first. Without bars, the card shows its title alone. */
  bars?: readonly ChartBarResponse[];
  /** Step of the bars, which writes their labels. */
  granularity?: StatsGranularity;
  /** Period of the chart, which gives its step and its summary; 30 days without one. */
  period?: StatsPeriodOption;
  /** Class added to the card, to place it in the page. */
  className?: string;
}

/**
 * Card of the interactions of the period, bar by bar, from the Stats mockup: the value above each
 * bar, the last one in the accent, and the day or the week under it. On a phone, a smaller chart
 * without the values, with the first and the last label only (MobileStats mockup). Assistive
 * technologies read the chart as one image, named by its summary.
 */
export function InteractionsChart({
  bars = [],
  granularity,
  period = getStatsPeriodOption(undefined),
  className,
}: InteractionsChartProps) {
  const ratios = getBarRatios(bars);
  const lastIndex = bars.length - 1;
  const summary = summarizeChart({ bars, period });

  return (
    <Card className={[styles.card, className].filter(Boolean).join(' ')}>
      <div className={styles.head}>
        <h2 className={styles.title}>{STATS_TEXTS.interactions}</h2>
        <span aria-hidden="true" className={styles.separator}>
          {STATS_TEXTS.separator}
        </span>
        <span className={styles.unit}>{period.unit}</span>
      </div>
      {bars.length > 0 && (
        <>
          <figure role="img" aria-label={summary} className={styles.figure}>
            {bars.map((bar, index) => (
              <div key={bar.start} className={styles.column}>
                <span className={styles.value}>{formatCount(bar.interactions)}</span>
                <div
                  className={styles.barRecipe({ current: index === lastIndex })}
                  style={{ height: `calc(${styles.barMaxHeight} * ${String(ratios[index] ?? 0)})` }}
                />
              </div>
            ))}
          </figure>
          <div className={styles.labels}>
            {bars.map((bar) => (
              <span key={bar.start} className={styles.label}>
                {formatBarLabel({ start: bar.start, granularity, weekPrefix: period.weekPrefix })}
              </span>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
