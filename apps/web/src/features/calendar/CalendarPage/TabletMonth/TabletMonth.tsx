import { CalendarEvent, type EventMoveState, Icon, visuallyHidden } from '@fanal/ui';

import { DRAG_TEXTS } from '../../constants/drag';
import { CALENDAR_TEXTS, WEEKDAY_HEADS } from '../../constants/texts';
import type { CalendarDay, CalendarEntry } from '../../types';
import { formatDayLabel } from '../../utils/days';
import { type DropDay, isDayClosed } from '../../utils/drag';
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
  /** Day of the post held, `YYYY-MM-DD`: the other days that do not take it are dimmed meanwhile. */
  heldDate?: string;
  /** Day under the post held, and what it does with it; none by default. */
  dropDay?: DropDay;
  /** Step of the move of each post that has one, by id. */
  moveStates?: ReadonlyMap<string, EventMoveState>;
}

/** Posts of a grid without them. */
const NO_ENTRIES: ReadonlyMap<string, readonly CalendarEntry[]> = new Map();

/** Steps of a grid without any move. */
const NO_MOVE_STATES: ReadonlyMap<string, EventMoveState> = new Map();

/**
 * Grid of a month on a tablet, from the TabletCalendar mockup: the heads « LUN. » to « DIM. »,
 * then each day as a button that chooses it, with its number and the short form of its posts,
 * whose detail the panel of the day chosen gives. Assistive technologies read each day in full,
 * « jeudi 3 décembre », whether it is chosen, and today as the current date. The days of the weeks
 * around the month show on the muted surface, without posts, and cannot be chosen.
 *
 * A post of the panel may be dropped on a day of the month: the day under it shows the time the post
 * keeps, or why it does not take it. The short forms themselves, too small for a finger, are not
 * dragged.
 */
export function TabletMonth({
  days = [],
  entriesByDay = NO_ENTRIES,
  today,
  selected,
  onSelect,
  isUpdating = false,
  heldDate,
  dropDay,
  moveStates = NO_MOVE_STATES,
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
            isClosed={isDayClosed({ day, today, heldDate })}
            dropDay={dropDay?.date === day.date ? dropDay : undefined}
            moveStates={moveStates}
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
  /** Whether a post is held and the day does not take it. */
  isClosed: boolean;
  /** What the day does with the post held over it, if any. */
  dropDay: DropDay | undefined;
  /** Step of the move of each post that has one, by id. */
  moveStates: ReadonlyMap<string, EventMoveState>;
}

/** Look of the day under the post held; the day it comes from shows the place left behind alone. */
const DROP_DAY_STYLES: Readonly<Record<DropDay['kind'], string | undefined>> = {
  own: undefined,
  open: styles.targetCell,
  refused: styles.refusedCell,
};

/**
 * A cell of the grid: a day of the month, a button named by the day in full, or a day of the weeks
 * around the month, hidden from assistive technologies.
 */
function TabletDay({
  day,
  entries = [],
  isToday,
  isSelected,
  onSelect,
  isClosed,
  dropDay,
  moveStates,
}: TabletDayProps) {
  const cellClassName = [
    styles.cell,
    day.isInMonth ? undefined : styles.otherMonthCell,
    isClosed ? styles.closedCell : undefined,
    dropDay ? DROP_DAY_STYLES[dropDay.kind] : undefined,
  ]
    .filter(Boolean)
    .join(' ');
  const refusal = dropDay?.kind === 'refused' && (
    <span aria-hidden="true" className={styles.refusal}>
      <Icon name="alert" className={styles.refusalIcon} />
      {DRAG_TEXTS[dropDay.reason]}
    </span>
  );
  if (!day.isInMonth) {
    return (
      <li aria-hidden="true" data-drop-day={day.date} className={cellClassName}>
        <span className={`${numberStyles.dayNumber} ${numberStyles.otherMonthNumber}`}>
          {day.dayNumber}
        </span>
        {refusal}
      </li>
    );
  }
  const numberClassName = isToday
    ? `${numberStyles.dayNumber} ${numberStyles.todayNumber}`
    : numberStyles.dayNumber;
  return (
    <li data-drop-day={day.date} className={cellClassName}>
      <button
        type="button"
        aria-pressed={isSelected}
        aria-current={isToday ? 'date' : undefined}
        className={styles.day}
        onClick={() => {
          onSelect?.(day.date);
        }}
      >
        <span aria-hidden="true" className={numberClassName}>
          {day.dayNumber}
        </span>
        <span className={visuallyHidden}>{formatDayLabel(day.date)}</span>
        {dropDay?.kind === 'open' && (
          <span aria-hidden="true" className={styles.preview}>
            {dropDay.time}
          </span>
        )}
        {refusal}
        {entries.map((entry) => (
          <span key={entry.id} data-post-line={entry.id} className={styles.line}>
            <CalendarEvent
              status={entry.status}
              time={entry.time}
              title={entry.title}
              compact
              moveState={moveStates.get(entry.id)}
              className={styles.event}
            />
          </span>
        ))}
      </button>
    </li>
  );
}
