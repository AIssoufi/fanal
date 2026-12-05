import { hiddenOnPhone } from '../../styles/visibility.css';
import { ResponsiveText } from '../ResponsiveText/ResponsiveText';
import * as styles from './FigureCards.css';
import type { FigureCard } from './types';

/** Props of {@link FigureCards}. */
export interface FigureCardsProps {
  /** Figures to show, in order. Without figures, nothing renders. */
  figures?: readonly FigureCard[];
  /** Class added to the grid, to lay it out in its page. */
  className?: string;
}

/**
 * Grid of key figures, each in a card with what it counts, the figure and how to read it, from
 * the Stats and Dashboard mockups. On a phone, two by two and without the line on how to read
 * them (MobileStats mockup). A figure may have a shorter label and line for phones and tablets,
 * and be left out on a phone (TabletHome and MobileHome mockups). Renders a description list,
 * which reads each label with its figure.
 */
export function FigureCards({ figures = [], className }: FigureCardsProps) {
  if (figures.length === 0) {
    return null;
  }
  return (
    <dl className={[styles.grid, className].filter(Boolean).join(' ')}>
      {figures.map(({ label, value, hint = '', compactLabel, compactHint, isHiddenOnPhone }) => {
        const hasHint = hint !== '' || (compactHint !== undefined && compactHint !== '');
        const className = isHiddenOnPhone ? `${styles.figure} ${hiddenOnPhone}` : styles.figure;
        return (
          <div key={label} className={className}>
            <dt className={styles.label}>
              <ResponsiveText wide={label} compact={compactLabel} />
            </dt>
            <dd className={styles.value}>{value}</dd>
            {hasHint && (
              <dd className={styles.hint}>
                <ResponsiveText wide={hint} compact={compactHint} />
              </dd>
            )}
          </div>
        );
      })}
    </dl>
  );
}
