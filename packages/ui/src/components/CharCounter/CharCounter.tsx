import { type Network, NETWORKS } from '../../constants/networks';
import { visuallyHidden } from '../../styles/visuallyHidden.css';
import { formatCount, getCountLevel, getOverLimitSentence } from '../../utils/characterCount';
import { joinClassNames } from '../../utils/classNames';
import { isNetwork } from '../../utils/networks';
import * as styles from './CharCounter.css';

/** Props of {@link CharCounter}. */
export interface CharCounterProps {
  /** Network the text is counted for. An unknown network renders nothing. */
  network?: Network;
  /** Characters typed. A negative or non-number value counts as 0. */
  count?: number;
  /** Most characters allowed. Defaults to the limit of the network. */
  limit?: number;
  /** Class added to the pill, to place it. */
  className?: string;
}

/**
 * Pill under the editor that counts the characters of a text for one network ("X 292 / 280").
 * Past the limit it turns to danger, and a sentence hidden from sight explains it to screen
 * readers, since the color alone does not.
 */
export function CharCounter({ network, count, limit, className }: CharCounterProps) {
  if (!isNetwork(network)) {
    return null;
  }
  const { name, characterLimit } = NETWORKS[network];
  const countParams = { count, limit: limit ?? characterLimit };
  const isOver = getCountLevel(countParams) === 'over';
  const overLimitSentence = getOverLimitSentence({ ...countParams, network });

  return (
    <span className={joinClassNames([styles.counterRecipe({ over: isOver }), className])}>
      <strong className={styles.network}>{name}</strong>
      {formatCount(countParams)}
      {overLimitSentence && <span className={visuallyHidden}>{overLimitSentence}</span>}
    </span>
  );
}
