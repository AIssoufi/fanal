import { CalendarEvent, visuallyHidden } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { CALENDAR_TEXTS, WEEKDAY_HEADS } from '../../constants/texts';
import type { CalendarDay, CalendarEntry } from '../../types';
import { formatDayLabel } from '../../utils/days';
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
}

/** Posts of a grid without them. */
const NO_ENTRIES: ReadonlyMap<string, readonly CalendarEntry[]> = new Map();

/**
 * Grid of a month, from the Calendar mockup: the heads « LUN. » to « DIM. », then each day with
 * its number and the posts of its day, each one a link to the week of its day, where it shows in
 * detail. The days of the
 * weeks around the month show on the muted surface, without their posts. Today shows its number
 * on the accent color and is the current date for assistive technologies, which read each day in
 * full, « jeudi 3 décembre ». The grid takes the focus, so that the keyboard scrolls it on a
 * narrow screen.
 */
export function MonthGrid({
  days = [],
  entriesByDay = NO_ENTRIES,
  today,
  isUpdating = false,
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
            />
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Props of {@link MonthDay}. */
interface MonthDayProps {
  /** The day. */
  day: CalendarDay;
  /** Its posts, the earliest first; none for a day of the weeks around the month. */
  entries: readonly CalendarEntry[] | undefined;
  /** Whether it is today. */
  isToday: boolean;
}

/** A day of the grid: its number, its name for assistive technologies, then its posts. */
function MonthDay({ day, entries = [], isToday }: MonthDayProps) {
  const dayClassName = day.isInMonth ? styles.day : `${styles.day} ${styles.otherMonthDay}`;
  const numberClassNames = [
    numberStyles.dayNumber,
    day.isInMonth ? undefined : numberStyles.otherMonthNumber,
    isToday ? numberStyles.todayNumber : undefined,
  ];
  return (
    <li aria-current={isToday ? 'date' : undefined} className={dayClassName}>
      <span aria-hidden="true" className={numberClassNames.filter(Boolean).join(' ')}>
        {day.dayNumber}
      </span>
      <span className={visuallyHidden}>{formatDayLabel(day.date)}</span>
      {entries.length > 0 && (
        <ul className={styles.events}>
          {entries.map((entry) => (
            <li key={entry.id}>
              <Link
                to="/calendrier"
                search={{ vue: 'semaine', jour: entry.date, publication: entry.id }}
                className={styles.eventLink}
              >
                <CalendarEvent
                  status={entry.status}
                  time={entry.time}
                  title={entry.title}
                  networks={entry.networks}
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
