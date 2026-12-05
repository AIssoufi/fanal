import { Card } from '@fanal/ui';

import type { HistoryLine } from '../../utils/history';
import { REVIEW_TEXTS } from '../../constants/texts';
import * as styles from './HistoryCard.css';

/** Props of {@link HistoryCard}. */
export interface HistoryCardProps {
  /** Events of the post, the latest first; an empty list without them. */
  lines?: readonly HistoryLine[];
}

/**
 * History of a post, from the Review mockup: each event, the latest first, with who did it, what
 * and when. The list stays empty while the history loads or when it cannot be read.
 */
export function HistoryCard({ lines = [] }: HistoryCardProps) {
  return (
    <Card title={REVIEW_TEXTS.history}>
      <ol className={styles.list}>
        {lines.map(({ who, what, when }, index) => (
          // Two events may say the same at the same minute: their place tells them apart.
          <li key={`${String(index)}-${who}-${what}`} className={styles.item}>
            <span aria-hidden="true" className={styles.dot} />
            <span>
              <strong className={styles.who}>{who}</strong> {what}
              {when !== '' && (
                <>
                  {' · '}
                  <span className={styles.when}>{when}</span>
                </>
              )}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
