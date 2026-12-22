import { CalendarEvent, type EventMoveState, Icon, visuallyHidden } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { DRAG_TEXTS } from '../../constants/drag';
import { CALENDAR_TEXTS, WEEKDAY_HEADS } from '../../constants/texts';
import type { PressParams } from '../../hooks/usePointerDrag/usePointerDrag';
import type { CalendarDay, CalendarEntry } from '../../types';
import { formatDayLabel } from '../../utils/days';
import { type DropDay, getDayRefusal } from '../../utils/drag';
import * as numberStyles from '../dayNumber.css';
import * as styles from './MonthGrid.css';

/** Props of {@link MonthGrid}. */
export interface MonthGridProps {
  /** Days of the grid, whole weeks from Monday; an empty grid without them. */
  days?: readonly CalendarDay[];
  /** Posts of each day of the month, by `YYYY-MM-DD`. */
  entriesByDay?: ReadonlyMap<string, readonly CalendarEntry[]>;
  /** Day that it is, `YYYY-MM-DD`, drawn on the accent color. */
  today?: string;
  /** Whether the posts are those of another month or filter, still loading. */
  isUpdating?: boolean;
  /** Day of the post held, `YYYY-MM-DD`: the other days that do not take it are dimmed meanwhile. */
  heldDate?: string;
  /** Day under the post held, and what it does with it; none by default. */
  dropDay?: DropDay;
  /** Step of the move of each post that has one, by id. */
  moveStates?: ReadonlyMap<string, EventMoveState>;
  /** Ids of the posts being saved, which cannot be held again. */
  savingIds?: ReadonlySet<string>;
  /** Called when a post, by its id, is pressed; without it, no post can be dragged. */
  onPressPost?: (press: PressParams<string>) => void;
}

/** Posts of a grid without them. */
const NO_ENTRIES: ReadonlyMap<string, readonly CalendarEntry[]> = new Map();

/** Steps of a grid without any move. */
const NO_MOVE_STATES: ReadonlyMap<string, EventMoveState> = new Map();

/** Posts of a grid where none is being saved. */
const NO_SAVING: ReadonlySet<string> = new Set();

/**
 * Grid of a month, from the Calendar mockup: the heads « LUN. » to « DIM. », then each day with
 * its number and the posts of its day, each one a link to the week of its day, where it shows in
 * detail. The days of the
 * weeks around the month show on the muted surface, without their posts. Today shows its number
 * on the accent color and is the current date for assistive technologies, which read each day in
 * full, « jeudi 3 décembre ». The grid takes the focus, so that the keyboard scrolls it on a
 * narrow screen.
 *
 * While a post is held, the days that do not take it are dimmed, and the one under it shows the time
 * the post keeps, or why it does not take it.
 */
export function MonthGrid({
  days = [],
  entriesByDay = NO_ENTRIES,
  today,
  isUpdating = false,
  heldDate,
  dropDay,
  moveStates = NO_MOVE_STATES,
  savingIds = NO_SAVING,
  onPressPost,
}: MonthGridProps) {
  return (
    // The grid scrolls on a narrow screen: it takes the focus, so that the keyboard scrolls it.
    <section
      aria-label={CALENDAR_TEXTS.monthGrid}
      aria-busy={isUpdating}
      tabIndex={0}
      className={styles.grid}
    >
      <div className={styles.content}>
        <div aria-hidden="true" className={styles.weekdays}>
          {WEEKDAY_HEADS.map((head) => (
            <span key={head} className={styles.weekday}>
              {head}
            </span>
          ))}
        </div>
        <ol className={styles.days}>
          {days.map((day) => (
            <MonthDay
              key={day.date}
              day={day}
              entries={day.isInMonth ? entriesByDay.get(day.date) : undefined}
              isToday={day.date === today}
              isClosed={isClosedTo({ day, today, heldDate })}
              dropDay={dropDay?.date === day.date ? dropDay : undefined}
              moveStates={moveStates}
              savingIds={savingIds}
              onPressPost={onPressPost}
            />
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Parameters of {@link isClosedTo}. */
interface IsClosedToParams extends Pick<MonthGridProps, 'today' | 'heldDate'> {
  /** The day. */
  day: CalendarDay;
}

/** Tells whether a post is held and a day does not take it; its own day is never refused. */
function isClosedTo({ day, today, heldDate }: IsClosedToParams): boolean {
  const isAnotherDay = heldDate !== undefined && heldDate !== day.date;
  return isAnotherDay && getDayRefusal({ day, today }) !== undefined;
}

/** Props of {@link MonthDay}. */
interface MonthDayProps
  extends
    Required<Pick<MonthGridProps, 'moveStates' | 'savingIds'>>,
    Pick<MonthGridProps, 'onPressPost'> {
  /** The day. */
  day: CalendarDay;
  /** Its posts, the earliest first; none for a day of the weeks around the month. */
  entries: readonly CalendarEntry[] | undefined;
  /** Whether it is today. */
  isToday: boolean;
  /** Whether a post is held and the day does not take it. */
  isClosed: boolean;
  /** What the day does with the post held over it, if any. */
  dropDay: DropDay | undefined;
}

/** Look of the day under the post held; the day it comes from shows the place left behind alone. */
const DROP_DAY_STYLES: Readonly<Record<DropDay['kind'], string | undefined>> = {
  own: undefined,
  open: styles.targetDay,
  refused: styles.refusedDay,
};

/** A day of the grid: its number, its name for assistive technologies, then its posts. */
function MonthDay({
  day,
  entries = [],
  isToday,
  isClosed,
  dropDay,
  moveStates,
  savingIds,
  onPressPost,
}: MonthDayProps) {
  const dayClassNames = [
    styles.day,
    day.isInMonth ? undefined : styles.otherMonthDay,
    isClosed ? styles.closedDay : undefined,
    dropDay ? DROP_DAY_STYLES[dropDay.kind] : undefined,
  ];
  const numberClassNames = [
    numberStyles.dayNumber,
    day.isInMonth ? undefined : numberStyles.otherMonthNumber,
    isToday ? numberStyles.todayNumber : undefined,
  ];
  return (
    <li
      aria-current={isToday ? 'date' : undefined}
      data-drop-day={day.date}
      className={dayClassNames.filter(Boolean).join(' ')}
    >
      <span aria-hidden="true" className={numberClassNames.filter(Boolean).join(' ')}>
        {day.dayNumber}
      </span>
      <span className={visuallyHidden}>{formatDayLabel(day.date)}</span>
      {dropDay?.kind === 'open' && (
        <span aria-hidden="true" className={styles.preview}>
          <Icon name="clock" className={styles.targetIcon} />
          {dropDay.time}
        </span>
      )}
      {dropDay?.kind === 'refused' && (
        <span aria-hidden="true" className={styles.refusal}>
          <Icon name="alert" className={styles.targetIcon} />
          {DRAG_TEXTS[dropDay.reason]}
        </span>
      )}
      {entries.length > 0 && (
        <ul className={styles.events}>
          {entries.map((entry) => (
            <li key={entry.id}>
              <Link
                to="/calendrier"
                search={{ vue: 'semaine', jour: entry.date, publication: entry.id }}
                className={styles.eventLink}
                data-post-id={entry.id}
                onPointerDown={(event) => {
                  onPressPost?.({ event, item: entry.id });
                }}
              >
                <CalendarEvent
                  status={entry.status}
                  time={entry.time}
                  title={entry.title}
                  networks={entry.networks}
                  movable={onPressPost && entry.canMove && !savingIds.has(entry.id)}
                  moveState={moveStates.get(entry.id)}
                  className={styles.event}
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
