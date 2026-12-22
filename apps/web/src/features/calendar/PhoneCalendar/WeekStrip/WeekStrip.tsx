import { CALENDAR_TEXTS } from '../../constants/texts';
import type { WeekDay } from '../../types';
import { formatDayLabel, formatShortWeekday } from '../../utils/days';
import { type DropDay, isDayClosed } from '../../utils/drag';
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
  /** Day of the post held, `YYYY-MM-DD`: the other days that do not take it are dimmed meanwhile. */
  heldDate?: string;
  /** Day under the post held, and what it does with it; none by default. */
  dropDay?: DropDay;
}

/** Look of the day under the post held; the day it comes from keeps its own. */
const DROP_DAY_STYLES: Readonly<Record<DropDay['kind'], string | undefined>> = {
  own: undefined,
  open: styles.targetDay,
  refused: styles.refusedDay,
};

/** Days without posts. */
const NO_DAYS: ReadonlySet<string> = new Set();

/**
 * The week at the top of the calendar of a phone, from the MobileCalendar mockup: a group of seven
 * buttons, each named by its day in full, « jeudi 3 décembre », with its short weekday, its number
 * and a dot when it has posts. The day chosen is pressed, and today is the current date. A post of
 * the day may be dropped on another one, which takes the look of a target or of a refusal; the card
 * held says the date, or why not, since a day has no room for it.
 */
export function WeekStrip({
  days = [],
  today,
  selected,
  daysWithPosts = NO_DAYS,
  onSelect,
  heldDate,
  dropDay,
}: WeekStripProps) {
  return (
    <div role="group" aria-label={CALENDAR_TEXTS.weekDays} className={styles.strip}>
      {days.map(({ date, dayNumber }) => {
        const dotClassName = daysWithPosts.has(date)
          ? `${styles.dot} ${styles.dotWithPosts}`
          : styles.dot;
        const isClosed = isDayClosed({
          day: { date, dayNumber, isInMonth: true },
          today,
          heldDate,
        });
        const dayClassNames = [
          styles.day,
          isClosed ? styles.closedDay : undefined,
          dropDay?.date === date ? DROP_DAY_STYLES[dropDay.kind] : undefined,
        ];
        return (
          <button
            key={date}
            type="button"
            aria-label={formatDayLabel(date)}
            aria-pressed={date === selected}
            aria-current={date === today ? 'date' : undefined}
            data-drop-day={date}
            className={dayClassNames.filter(Boolean).join(' ')}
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
