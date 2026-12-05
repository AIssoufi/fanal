import { CALENDAR_TEXTS } from '../../constants/texts';
import type { WeekDay } from '../../types';
import { formatDayLabel, formatShortWeekday } from '../../utils/days';
import * as styles from './WeekStrip.css';

/** Props of {@link WeekStrip}. */
export interface WeekStripProps {
  /** Days of the week, from Monday; an empty group without them. */
  days?: readonly WeekDay[];
  /** Day that it is, `YYYY-MM-DD`, on the light accent. */
  today?: string;
  /** Day chosen, `YYYY-MM-DD`, pressed, on the accent. */
  selected?: string;
  /** Days that have posts, `YYYY-MM-DD`, which show a dot. */
  daysWithPosts?: ReadonlySet<string>;
  /** Called with the day that the user chooses, `YYYY-MM-DD`. */
  onSelect?: (day: string) => void;
}

/** Days without posts. */
const NO_DAYS: ReadonlySet<string> = new Set();

/**
 * The week at the top of the calendar of a phone, from the MobileCalendar mockup: a group of seven
 * buttons, each named by its day in full, « jeudi 3 décembre », with its short weekday, its number
 * and a dot when it has posts. The day chosen is pressed, and today is the current date.
 */
export function WeekStrip({
  days = [],
  today,
  selected,
  daysWithPosts = NO_DAYS,
  onSelect,
}: WeekStripProps) {
  return (
    <div role="group" aria-label={CALENDAR_TEXTS.weekDays} className={styles.strip}>
      {days.map(({ date, dayNumber }) => {
        const dotClassName = daysWithPosts.has(date)
          ? `${styles.dot} ${styles.dotWithPosts}`
          : styles.dot;
        return (
          <button
            key={date}
            type="button"
            aria-label={formatDayLabel(date)}
            aria-pressed={date === selected}
            aria-current={date === today ? 'date' : undefined}
            className={styles.day}
            onClick={() => {
              onSelect?.(date);
            }}
          >
            <span className={styles.weekday}>{formatShortWeekday(date)}</span>
            <span className={styles.number}>{dayNumber}</span>
            <span aria-hidden="true" className={dotClassName} />
          </button>
        );
      })}
    </div>
  );
}
