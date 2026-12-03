import type { ReactNode } from 'react';

import { isEmptyNode } from '../../../utils/nodes';
import * as cardStyles from '../Card.css';

/** Props of {@link CardStat}. */
export interface CardStatProps {
  /** The key figure, such as `12`. */
  value?: ReactNode;
  /** What the figure counts, such as "Programmées ce mois". */
  label?: ReactNode;
}

/**
 * Key figure of a summary card, in the `display-lg` style, with its label below. Place it
 * directly in a {@link Card}, which spaces the two lines and sets the color of the label.
 */
export function CardStat({ value, label }: CardStatProps) {
  return (
    <>
      {!isEmptyNode(value) && <span className={cardStyles.stat}>{value}</span>}
      {!isEmptyNode(label) && <span className={cardStyles.meta}>{label}</span>}
    </>
  );
}
