import { SegmentedControl } from '@fanal/ui';

import type { StatsPeriod } from '../../../../api/types';
import { PAGES } from '../../../../router/constants';
import { DEFAULT_STATS_PERIOD, STATS_PERIODS } from '../../constants/periods';
import { STATS_TEXTS } from '../../constants/texts';
import { getStatsPeriodOption } from '../../utils/periods';
import * as styles from './StatsHeader.css';

/** Props of {@link StatsHeader}. */
export interface StatsHeaderProps {
  /**
   * Period shown, whose button is pressed.
   *
   * @default '30d'
   */
  period?: StatsPeriod;
  /** Called with the period that the user presses, unless it is already shown. */
  onPeriodChange?: (period: StatsPeriod) => void;
}

/**
 * Header of the Stats screen: the title "Statistiques", the line "Données de démonstration" and
 * the three periods. On a phone, the line comes under the title and the periods take the whole
 * width (MobileStats mockup); from a tablet, the line goes above the title with the name of the
 * period, and the periods on the right (Stats mockup).
 */
export function StatsHeader({ period = DEFAULT_STATS_PERIOD, onPeriodChange }: StatsHeaderProps) {
  const option = getStatsPeriodOption(period);

  return (
    <header className={styles.header}>
      <div className={styles.titles}>
        <h1 className={styles.title}>{PAGES.stats.title}</h1>
        <p className={styles.eyebrow}>
          {STATS_TEXTS.demoData}
          <span className={styles.periodName}>
            {STATS_TEXTS.separator}
            {option.longLabel}
          </span>
        </p>
      </div>
      <SegmentedControl
        label={STATS_TEXTS.periods}
        options={STATS_PERIODS}
        value={option.value}
        onChange={onPeriodChange}
        className={styles.periods}
      />
    </header>
  );
}
