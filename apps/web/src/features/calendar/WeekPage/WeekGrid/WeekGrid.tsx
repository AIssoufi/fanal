import { CalendarEvent, visuallyHidden } from '@fanal/ui';

import { CALENDAR_TEXTS } from '../../constants/texts';
import type { CalendarEntry, WeekDay } from '../../types';
import { formatDayLabel, formatShortWeekday } from '../../utils/days';
import { listHourLabels } from '../../utils/week';
import { getPlacementStyle, type NowLine, placeDayEntries } from '../../utils/weekLayout';
import * as styles from './WeekGrid.css';

/** Hours of the week, « 08:00 » to « 19:00 ». */
const HOUR_LABELS = listHourLabels();

/** Posts of a week without them. */
const NO_ENTRIES: ReadonlyMap<string, readonly CalendarEntry[]> = new Map();

/** Props of {@link WeekGrid}. */
export interface WeekGridProps {
  /** Days of the week, from Monday; an empty week without them. */
  days?: readonly WeekDay[];
  /** Posts of each day, by `YYYY-MM-DD`. */
  entriesByDay?: ReadonlyMap<string, readonly CalendarEntry[]>;
  /** Day that it is, `YYYY-MM-DD`, drawn on the accent color. */
  today?: string;
  /** Id of the post detailed, outlined and pressed. */
  selectedId?: string;
  /** Called with the id of the post that the user picks. */
  onSelect?: (id: string) => void;
  /** Line of the time it is, in the day of today; none by default. */
  nowLine?: NowLine;
  /**
   * Whether the posts are those of another week, still loading.
   *
   * @default false
   */
  isUpdating?: boolean;
}

/**
 * Week of the calendar, from the CalendarWeek mockup: the hours from 08:00 to 20:00 on the left,
 * then each day under its short weekday and its number, with its posts at their time, side by
 * side when they would cover each other. Each post is a button that details it, pressed and
 * outlined while it is detailed. Today shows its number on the accent color and the line of the
 * time it is, and is the current date for assistive technologies, which read each day in full.
 * The week takes the focus, so that the keyboard scrolls it on a narrow screen.
 */
export function WeekGrid({
  days = [],
  entriesByDay = NO_ENTRIES,
  today,
  selectedId,
  onSelect,
  nowLine,
  isUpdating = false,
}: WeekGridProps) {
  return (
    // The week scrolls on a narrow screen: it takes the focus, so that the keyboard scrolls it.
    <section
      aria-label={CALENDAR_TEXTS.weekGrid}
      aria-busy={isUpdating}
      tabIndex={0}
      className={styles.grid}
    >
      <div className={styles.content}>
        <div aria-hidden="true" className={styles.heads}>
          <span className={styles.corner} />
          {days.map(({ date, dayNumber }) => {
            const isToday = date === today;
            return (
              <span key={date} className={styles.head}>
                <span className={styles.weekday}>{formatShortWeekday(date)}</span>
                <span
                  className={
                    isToday ? `${styles.dayNumber} ${styles.todayNumber}` : styles.dayNumber
                  }
                >
                  {dayNumber}
                </span>
              </span>
            );
          })}
        </div>
        <div className={styles.body}>
          <div aria-hidden="true" className={styles.hours}>
            {HOUR_LABELS.map((label) => (
              <span key={label} className={styles.hour}>
                {label}
              </span>
            ))}
          </div>
          <ol className={styles.days}>
            {days.map(({ date }) => (
              <WeekGridDay
                key={date}
                date={date}
                entries={entriesByDay.get(date)}
                isToday={date === today}
                selectedId={selectedId}
                onSelect={onSelect}
                nowTop={nowLine?.date === date ? nowLine.top : undefined}
              />
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** Props of {@link WeekGridDay}. */
interface WeekGridDayProps {
  /** The day, `YYYY-MM-DD`. */
  date: string;
  /** Its posts, the earliest first. */
  entries: readonly CalendarEntry[] | undefined;
  /** Whether it is today. */
  isToday: boolean;
  /** Id of the post detailed. */
  selectedId: string | undefined;
  /** Called with the id of the post that the user picks. */
  onSelect: ((id: string) => void) | undefined;
  /** Distance of the line of the time it is from the top of the day, in pixels, today only. */
  nowTop: number | undefined;
}

/** A day of the week: its name for assistive technologies, its posts, and the time it is today. */
function WeekGridDay({
  date,
  entries = [],
  isToday,
  selectedId,
  onSelect,
  nowTop,
}: WeekGridDayProps) {
  const placed = placeDayEntries(entries);
  return (
    <li aria-current={isToday ? 'date' : undefined} className={styles.day}>
      <span className={visuallyHidden}>{formatDayLabel(date)}</span>
      {placed.length > 0 && (
        <ul className={styles.events}>
          {placed.map(({ entry, ...placement }) => {
            const isSelected = entry.id === selectedId;
            return (
              <li key={entry.id} className={styles.eventItem} style={getPlacementStyle(placement)}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  className={styles.eventButton}
                  onClick={() => onSelect?.(entry.id)}
                >
                  <CalendarEvent
                    status={entry.status}
                    time={entry.time}
                    title={entry.title}
                    compact
                    className={
                      isSelected ? `${styles.event} ${styles.selectedEvent}` : styles.event
                    }
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {nowTop !== undefined && (
        <span
          aria-hidden="true"
          className={styles.nowLine}
          style={{ top: `${String(nowTop)}px` }}
        />
      )}
    </li>
  );
}
