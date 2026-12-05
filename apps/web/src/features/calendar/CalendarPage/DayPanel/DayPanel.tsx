import { Card } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { CALENDAR_TEXTS } from '../../constants/texts';
import type { CalendarEntry } from '../../types';
import { formatSelectedDayMeta } from '../../utils/selectedDay';
import * as styles from './DayPanel.css';

/** Props of {@link DayPanel}. */
export interface DayPanelProps {
  /** Title of the day, « Aujourd’hui, jeudi 3 décembre »; the card has no head without it. */
  title?: string;
  /** Posts of the day, the earliest first. Without posts, the card says so. */
  entries?: readonly CalendarEntry[];
}

/**
 * The posts of the day chosen on a tablet, under the month, from the TabletCalendar mockup: each
 * one with its time, its title, its state and its networks, a link to its week, where it shows in
 * detail; « Rien de prévu ce jour-là. » without any.
 */
export function DayPanel({ title, entries = [] }: DayPanelProps) {
  return (
    <Card title={title}>
      {entries.length === 0 ? (
        <p className={styles.empty}>{CALENDAR_TEXTS.nothingThatDay}</p>
      ) : (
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
      )}
    </Card>
  );
}
