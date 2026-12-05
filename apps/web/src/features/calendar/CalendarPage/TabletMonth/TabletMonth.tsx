import { CalendarEvent } from '@fanal/ui';

import { CALENDAR_TEXTS, WEEKDAY_HEADS } from '../../constants/texts';
import type { CalendarDay, CalendarEntry } from '../../types';
import { formatDayLabel } from '../../utils/days';
import * as numberStyles from '../dayNumber.css';
import * as styles from './TabletMonth.css';

/** Props of {@link TabletMonth}. */
export interface TabletMonthProps {
  /** Days of the grid, whole weeks from Monday; an empty grid without them. */
  days?: readonly CalendarDay[];
  /** Posts of each day of the month, by `YYYY-MM-DD`. */
  entriesByDay?: ReadonlyMap<string, readonly CalendarEntry[]>;
  /** Day that it is, `YYYY-MM-DD`, drawn on the accent color. */
  today?: string;
  /** Day chosen, `YYYY-MM-DD`, whose button is pressed. */
  selected?: string;
  /** Called with the day that the user chooses, `YYYY-MM-DD`. */
  onSelect?: (day: string) => void;
  /** Whether the posts are those of another month, still loading. */
  isUpdating?: boolean;
}

/** Posts of a grid without them. */
const NO_ENTRIES: ReadonlyMap<string, readonly CalendarEntry[]> = new Map();

/**
 * Grid of a month on a tablet, from the TabletCalendar mockup: the heads « LUN. » to « DIM. »,
 * then each day as a button that chooses it, with its number and the short form of its posts,
 * whose detail the panel of the day chosen gives. Assistive technologies read each day in full,
 * « jeudi 3 décembre », whether it is chosen, and today as the current date. The days of the weeks
 * around the month show on the muted surface, without posts, and cannot be chosen.
 */
export function TabletMonth({
  days = [],
  entriesByDay = NO_ENTRIES,
  today,
  selected,
  onSelect,
  isUpdating = false,
}: TabletMonthProps) {
  return (
    <section aria-label={CALENDAR_TEXTS.monthGrid} aria-busy={isUpdating} className={styles.grid}>
      <div aria-hidden="true" className={styles.weekdays}>
        {WEEKDAY_HEADS.map((head) => (
          <span key={head} className={styles.weekday}>
            {head}
          </span>
        ))}
      </div>
      <ol className={styles.days}>
        {days.map((day) => (
          <TabletDay
            key={day.date}
            day={day}
            entries={entriesByDay.get(day.date)}
            isToday={day.date === today}
            isSelected={day.date === selected}
            onSelect={onSelect}
          />
        ))}
      </ol>
    </section>
  );
}

/** Props of {@link TabletDay}. */
interface TabletDayProps {
  /** The day. */
  day: CalendarDay;
  /** Its posts, the earliest first. */
  entries: readonly CalendarEntry[] | undefined;
  /** Whether it is today. */
  isToday: boolean;
  /** Whether it is the day chosen. */
  isSelected: boolean;
  /** Called with the day once chosen. */
  onSelect: ((day: string) => void) | undefined;
}

/**
 * A cell of the grid: a day of the month, a button named by the day in full, or a day of the weeks
 * around the month, hidden from assistive technologies.
 */
function TabletDay({ day, entries = [], isToday, isSelected, onSelect }: TabletDayProps) {
  if (!day.isInMonth) {
    return (
      <li aria-hidden="true" className={`${styles.cell} ${styles.otherMonthCell}`}>
        <span className={`${numberStyles.dayNumber} ${numberStyles.otherMonthNumber}`}>
          {day.dayNumber}
        </span>
      </li>
    );
  }
  const numberClassName = isToday
    ? `${numberStyles.dayNumber} ${numberStyles.todayNumber}`
    : numberStyles.dayNumber;
  return (
    <li className={styles.cell}>
      <button
        type="button"
        aria-label={formatDayLabel(day.date)}
        aria-pressed={isSelected}
        aria-current={isToday ? 'date' : undefined}
        className={styles.day}
        onClick={() => {
          onSelect?.(day.date);
        }}
      >
        <span className={numberClassName}>{day.dayNumber}</span>
        {entries.map((entry) => (
          <CalendarEvent
            key={entry.id}
            status={entry.status}
            time={entry.time}
            title={entry.title}
            compact
            className={styles.event}
          />
        ))}
      </button>
    </li>
  );
}
