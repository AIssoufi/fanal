import type { LegalBlock } from '../../types';
import { LegalText } from '../LegalText/LegalText';
import * as styles from './LegalBlockView.css';

/** Props of {@link LegalBlockView}. */
export interface LegalBlockViewProps {
  /** Block to show; nothing renders without one, or for an unknown kind. */
  block?: LegalBlock;
}

/**
 * A block of a section of a legal page: a paragraph, a table of terms written as a list of
 * definitions, a row per term, or a bulleted list.
 */
export function LegalBlockView({ block }: LegalBlockViewProps) {
  switch (block?.kind) {
    case 'paragraph':
      return (
        <p className={styles.paragraph}>
          <LegalText parts={block.parts} />
        </p>
      );
    case 'table':
      return (
        <dl className={styles.table}>
          {block.rows.map((row) => (
            <div key={row.term} className={styles.row}>
              <dt className={styles.term}>{row.term}</dt>
              <dd className={styles.definition}>
                <LegalText parts={row.parts} />
              </dd>
            </div>
          ))}
        </dl>
      );
    case 'bullets':
      return (
        <ul className={styles.bullets}>
          {block.items.map((parts, index) => (
            // The items never move: their place is their key.
            <li key={String(index)} className={styles.bullet}>
              <LegalText parts={parts} />
            </li>
          ))}
        </ul>
      );
    default:
      return null;
  }
}
