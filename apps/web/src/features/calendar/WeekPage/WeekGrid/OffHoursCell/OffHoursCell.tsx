import type { CalendarEntry } from '../../../types';
import {
  getOffHoursStyle,
  type OffHoursRow,
  placeOffHoursEntries,
} from '../../../utils/weekLayout';
import type { DropSlot } from '../../../utils/weekDrag';
import { OFF_HOURS_LABELS } from '../constants';
import { DropOutline } from '../DropOutline/DropOutline';
import { type EventDragProps, WeekGridEvents } from '../WeekGridEvents/WeekGridEvents';
import { pastWash } from '../pastWash.css';
import * as styles from './OffHoursCell.css';

/** Posts of a day without them. */
const NO_ENTRIES: readonly CalendarEntry[] = [];

/** Props of {@link OffHoursCell}. */
export interface OffHoursCellProps extends EventDragProps {
  /** The day, `YYYY-MM-DD`, which names the target of a drag. */
  date?: string;
  /** What the row does with the post held over it, if any. */
  dropKind?: DropSlot['kind'];
  /**
   * Whether a post is held and the row has passed.
   *
   * @default false
   */
  isPast?: boolean;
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
 * no post in that row. A post held may drop there: the row then shows a dashed outline, or that it
 * has passed.
 */
export function OffHoursCell({
  date,
  row = 'before',
  count = 0,
  entries = NO_ENTRIES,
  selectedId,
  onSelect,
  dropKind,
  isPast = false,
  ...dragProps
}: OffHoursCellProps) {
  const style = getOffHoursStyle(count);
  if (style === undefined) {
    return null;
  }
  return (
    <div
      data-drop-day={date}
      data-drop-row={row}
      className={`${styles.cell} ${styles.rowLine[row]}`}
      style={style}
    >
      {isPast && <span aria-hidden="true" className={pastWash} />}
      <WeekGridEvents
        placed={placeOffHoursEntries({ entries, row })}
        selectedId={selectedId}
        onSelect={onSelect}
        label={OFF_HOURS_LABELS[row]}
        {...dragProps}
      />
      <DropOutline kind={dropKind} />
    </div>
  );
}
