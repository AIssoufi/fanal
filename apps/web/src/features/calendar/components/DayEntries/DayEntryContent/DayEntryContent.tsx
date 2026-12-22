import { type EventMoveState, Spinner } from '@fanal/ui';

import { DRAG_TEXTS } from '../../../constants/drag';
import type { CalendarEntry } from '../../../types';
import { formatSelectedDayMeta } from '../../../utils/selectedDay';
import * as styles from './DayEntryContent.css';

/** Props of {@link DayEntryContent}. */
export interface DayEntryContentProps {
  /** The post. */
  entry: CalendarEntry;
  /** Step of its move to another date; none by default. */
  moveState?: EventMoveState;
}

/**
 * What the row of a post says: its time, its title, its state and its networks. The texts of the
 * place that a post held leaves are muted, and a post being saved says « Enregistrement… » in place
 * of its state.
 */
export function DayEntryContent({ entry, moveState }: DayEntryContentProps) {
  const { status, time, title } = entry;
  const withMuted = (className: string) =>
    moveState === 'left' ? `${className} ${styles.leftText}` : className;
  const isSaving = moveState === 'saving';
  return (
    <span className={styles.content}>
      <span className={withMuted(styles.timeRecipe({ status }))}>{time}</span>
      <span className={styles.texts}>
        <span className={withMuted(styles.title)}>{title}</span>
        <span className={withMuted(styles.metaRecipe({ status }))}>
          {isSaving ? (
            <span className={styles.savingLine}>
              <Spinner className={styles.savingMark} />
              {DRAG_TEXTS.saving}
            </span>
          ) : (
            formatSelectedDayMeta(entry)
          )}
        </span>
      </span>
    </span>
  );
}
