import { useId } from 'react';

import { DayEntries } from '../../components/DayEntries/DayEntries';
import type { CalendarEntry, WeekDay } from '../../types';
import { formatSelectedDayTitle } from '../../utils/selectedDay';
import * as styles from './WeekList.css';

/** Props of {@link WeekList}. */
export interface WeekListProps {
  /** The seven days of the week, Monday first; nothing renders without them. */
  days?: readonly WeekDay[];
  /** Posts of each day, by `YYYY-MM-DD`, the earliest first. */
  entriesByDay?: ReadonlyMap<string, readonly CalendarEntry[]>;
  /** Today, `YYYY-MM-DD`, whose title starts with « Aujourd’hui ». */
  today?: string;
  /** Whether the posts of another week are on their way, which assistive technologies hear. */
  isUpdating?: boolean;
  /** Called with the id of a post by its « Déplacer ». */
  onMove?: (postId: string) => void;
}

/** Map of a week without posts. */
const NO_ENTRIES: ReadonlyMap<string, readonly CalendarEntry[]> = new Map();

/**
 * Week of a phone, which has no mockup: in place of the hours of the CalendarWeek mockup, one
 * column of the days that have posts, each titled as the day of the MobileCalendar mockup
 * (« Aujourd’hui, jeudi 3 décembre ») with its posts, which open their detail. The days without
 * posts are left out; a week without any renders nothing, since its detail says so.
 */
export function WeekList({
  days = [],
  entriesByDay = NO_ENTRIES,
  today = '',
  isUpdating = false,
  onMove,
}: WeekListProps) {
  const listId = useId();
  const busyDays = days.filter(({ date }) => (entriesByDay.get(date)?.length ?? 0) > 0);
  if (busyDays.length === 0) {
    return null;
  }
  return (
    <div aria-busy={isUpdating} className={styles.list}>
      {busyDays.map(({ date }) => {
        const titleId = `${listId}-${date}`;
        return (
          <section key={date} aria-labelledby={titleId} className={styles.day}>
            <h2 id={titleId} className={styles.title}>
              {formatSelectedDayTitle({ day: date, today })}
            </h2>
            <DayEntries entries={entriesByDay.get(date)} onMove={onMove} />
          </section>
        );
      })}
    </div>
  );
}
