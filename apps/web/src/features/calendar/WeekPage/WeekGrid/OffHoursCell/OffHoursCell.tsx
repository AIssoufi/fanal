import type { CalendarEntry } from '../../../types';
import {
  getOffHoursStyle,
  type OffHoursRow,
  placeOffHoursEntries,
} from '../../../utils/weekLayout';
import { OFF_HOURS_LABELS } from '../constants';
import { WeekGridEvents } from '../WeekGridEvents/WeekGridEvents';
import * as styles from './OffHoursCell.css';

/** Posts of a day without them. */
const NO_ENTRIES: readonly CalendarEntry[] = [];

/** Props of {@link OffHoursCell}. */
export interface OffHoursCellProps {
  /**
   * Row of the cell: « Avant 8 h » above the hours, « Après 19 h » under them.
   *
   * @default 'before'
   */
  row?: OffHoursRow;
  /**
   * Posts that the row stacks in the day that has the most, which sets its height; the row is
   * left out without them.
   *
   * @default 0
   */
  count?: number;
  /** Posts of the day; the cell keeps those of its row. */
  entries?: readonly CalendarEntry[];
  /** Id of the post detailed, outlined and pressed. */
  selectedId?: string;
  /** Called with the id of the post that the user picks. */
  onSelect?: (id: string) => void;
}

/**
 * Cell of a day in a row out of the hours of the week, as decided on 6 December 2026: the posts
 * before 08:00, or after 19:00, one under the other with their real time, rather than moved into
 * the hours. Every day of the week gives the row the same height, set by the day that has the most;
 * the list is named after its row for assistive technologies. It renders nothing when the week has
 * no post in that row.
 */
export function OffHoursCell({
  row = 'before',
  count = 0,
  entries = NO_ENTRIES,
  selectedId,
  onSelect,
}: OffHoursCellProps) {
  const style = getOffHoursStyle(count);
  if (style === undefined) {
    return null;
  }
  return (
    <div className={`${styles.cell} ${styles.rowLine[row]}`} style={style}>
      <WeekGridEvents
        placed={placeOffHoursEntries({ entries, row })}
        selectedId={selectedId}
        onSelect={onSelect}
        label={OFF_HOURS_LABELS[row]}
      />
    </div>
  );
}
