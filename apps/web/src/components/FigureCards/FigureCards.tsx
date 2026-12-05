import * as styles from './FigureCards.css';
import type { FigureCard } from './types';

/** Props of {@link FigureCards}. */
export interface FigureCardsProps {
  /** Figures to show, in order. Without figures, nothing renders. */
  figures?: readonly FigureCard[];
}

/**
 * Grid of key figures, each in a card with what it counts, the figure and how to read it, from
 * the Stats and Dashboard mockups. On a phone, two by two and without the line on how to read
 * them (MobileStats mockup). Renders a description list, which reads each label with its figure.
 */
export function FigureCards({ figures = [] }: FigureCardsProps) {
  if (figures.length === 0) {
    return null;
  }
  return (
    <dl className={styles.grid}>
      {figures.map(({ label, value, hint }) => (
        <div key={label} className={styles.figure}>
          <dt className={styles.label}>{label}</dt>
          <dd className={styles.value}>{value}</dd>
          {hint !== undefined && hint !== '' && <dd className={styles.hint}>{hint}</dd>}
        </div>
      ))}
    </dl>
  );
}
