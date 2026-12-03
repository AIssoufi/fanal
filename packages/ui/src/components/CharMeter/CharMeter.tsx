import { type Network, NETWORKS } from '../../constants/networks';
import { visuallyHidden } from '../../styles/visuallyHidden.css';
import {
  formatCount,
  getCountLevel,
  getFillPercent,
  getOverLimitSentence,
} from '../../utils/characterCount';
import { joinClassNames } from '../../utils/classNames';
import { isNetwork } from '../../utils/networks';
import * as styles from './CharMeter.css';

/** Props of {@link CharMeter}. */
export interface CharMeterProps {
  /** Characters typed. A negative or non-number value counts as 0. */
  count?: number;
  /** Most characters allowed, or the limit of the network. Without both, the gauge stays empty. */
  limit?: number;
  /** Network the text is counted for; it names the limit in the over-limit sentence. */
  network?: Network;
  /** Class added to the row, to place it. */
  className?: string;
}

/**
 * Gauge under each message of a thread, with the count against the limit on its right. It turns
 * to warning past 90 % of the limit and to danger past the limit, where a sentence hidden from
 * sight explains the excess to screen readers.
 */
export function CharMeter({ count, limit, network, className }: CharMeterProps) {
  const networkLimit = isNetwork(network) ? NETWORKS[network].characterLimit : undefined;
  const countParams = { count, limit: limit ?? networkLimit };
  const level = getCountLevel(countParams);
  const overLimitSentence = getOverLimitSentence({ ...countParams, network });

  return (
    <div className={joinClassNames([styles.meter, className])}>
      <div className={styles.track} aria-hidden="true">
        <div
          className={styles.barRecipe({ level })}
          style={{ width: `${String(getFillPercent(countParams))}%` }}
        />
      </div>
      <span className={styles.valueRecipe({ level })}>{formatCount(countParams)}</span>
      {overLimitSentence && <span className={visuallyHidden}>{overLimitSentence}</span>}
    </div>
  );
}
