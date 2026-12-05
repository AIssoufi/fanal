import { Link } from '@tanstack/react-router';

import type { CalendarEntry } from '../../types';
import { formatSelectedDayMeta } from '../../utils/selectedDay';
import * as styles from './DayEntries.css';

/** Props of {@link DayEntries}. */
export interface DayEntriesProps {
  /** Posts of the day, the earliest first; nothing renders without them. */
  entries?: readonly CalendarEntry[];
}

/**
 * The posts of a day chosen on a tablet or a phone, from the TabletCalendar and MobileCalendar
 * mockups: each one a link to its week, where it shows in detail, with its time, its title, its
 * state and its networks, « Programmée · LinkedIn », in the colors of its state.
 */
export function DayEntries({ entries = [] }: DayEntriesProps) {
  if (entries.length === 0) {
    return null;
  }
  return (
    <ul className={styles.list}>
      {entries.map((entry) => (
        <li key={entry.id}>
          <Link
            to="/calendrier"
            search={{ vue: 'semaine', jour: entry.date, publication: entry.id }}
            className={styles.entryRecipe({ status: entry.status })}
          >
            <span className={styles.timeRecipe({ status: entry.status })}>{entry.time}</span>
            <span className={styles.texts}>
              <span className={styles.title}>{entry.title}</span>
              <span className={styles.metaRecipe({ status: entry.status })}>
                {formatSelectedDayMeta(entry)}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
