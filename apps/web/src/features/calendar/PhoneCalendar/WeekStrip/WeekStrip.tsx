import { visuallyHidden } from '@fanal/ui';

import { CALENDAR_TEXTS } from '../../constants/texts';
import type { WeekDay } from '../../types';
import { formatDayWithPosts, formatShortWeekday } from '../../utils/days';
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
  /** Number of posts of each day, by `YYYY-MM-DD`: a day that has some shows a dot. */
  postCounts?: ReadonlyMap<string, number>;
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

/** A week without posts. */
const NO_POSTS: ReadonlyMap<string, number> = new Map();

/**
 * The week at the top of the calendar of a phone, from the MobileCalendar mockup: a group of seven
 * buttons, each with its short weekday, its number and a dot when it has posts, and named by its day
 * in full and the number of its posts, « jeudi 3 décembre, 2 publications ». The day chosen is pressed, and today is the current date. A post of
 * the day may be dropped on another one, which takes the look of a target or of a refusal; the card
 * held says the date, or why not, since a day has no room for it.
 */
export function WeekStrip({
  days = [],
  today,
  selected,
  postCounts = NO_POSTS,
  onSelect,
  heldDate,
  dropDay,
}: WeekStripProps) {
  return (
    <div role="group" aria-label={CALENDAR_TEXTS.weekDays} className={styles.strip}>
      {days.map(({ date, dayNumber }) => {
        const postCount = postCounts.get(date) ?? 0;
        const hasPosts = postCount > 0;
        const dotClassName = hasPosts ? `${styles.dot} ${styles.dotWithPosts}` : styles.dot;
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
            aria-pressed={date === selected}
            aria-current={date === today ? 'date' : undefined}
            data-drop-day={date}
            className={dayClassNames.filter(Boolean).join(' ')}
            onClick={() => {
              onSelect?.(date);
            }}
          >
            <span aria-hidden="true" className={styles.weekday}>
              {formatShortWeekday(date)}
            </span>
            <span aria-hidden="true" className={styles.number}>
              {dayNumber}
            </span>
            <span aria-hidden="true" className={dotClassName} />
            <span className={visuallyHidden}>{formatDayWithPosts({ date, postCount })}</span>
          </button>
        );
      })}
    </div>
  );
}
