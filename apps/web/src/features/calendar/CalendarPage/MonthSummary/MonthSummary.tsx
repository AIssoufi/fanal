import { Card, CardStat } from '@fanal/ui';

import { CALENDAR_TEXTS } from '../../constants/texts';
import type { CalendarCounts, CalendarEntry } from '../../types';
import { formatUpcomingMeta } from '../../utils/entries';
import { formatShortWeekday } from '../../utils/days';
import * as styles from './MonthSummary.css';

/** Props of {@link MonthSummary}. */
export interface MonthSummaryProps {
  /** Posts of the month by state; all at zero by default. */
  counts?: CalendarCounts;
  /** Posts of « À venir », the earliest first. */
  upcoming?: readonly CalendarEntry[];
}

/** Counters of a month without posts. */
const NO_COUNTS: CalendarCounts = { scheduled: 0, pendingReview: 0, draft: 0, published: 0 };

/**
 * Column on the right of the month, from the Calendar mockup: the number of posts « Programmées »,
 * « À valider », « Brouillons » and « Publiées » of the month, two by two, then « À venir », the
 * next posts to go out, each with its day, its title, its time and its networks.
 */
export function MonthSummary({ counts = NO_COUNTS, upcoming = [] }: MonthSummaryProps) {
  return (
    <aside className={styles.summary}>
      <Card>
        <div className={styles.counters}>
          <div className={styles.counter}>
            <CardStat value={counts.scheduled} label={CALENDAR_TEXTS.scheduled} />
          </div>
          <div className={styles.counter}>
            <CardStat value={counts.pendingReview} label={CALENDAR_TEXTS.pendingReview} />
          </div>
          <div className={styles.counter}>
            <CardStat value={counts.draft} label={CALENDAR_TEXTS.drafts} />
          </div>
          <div className={styles.counter}>
            <CardStat value={counts.published} label={CALENDAR_TEXTS.published} />
          </div>
        </div>
      </Card>
      <Card title={CALENDAR_TEXTS.upcoming}>
        {upcoming.length > 0 ? (
          <ul className={styles.upcoming}>
            {upcoming.map((entry) => (
              <li key={entry.id} className={styles.upcomingItem}>
                <span className={styles.upcomingDay}>
                  <span className={styles.upcomingWeekday}>{formatShortWeekday(entry.date)}</span>
                  <span className={styles.upcomingNumber}>{Number(entry.date.slice(-2))}</span>
                </span>
                <span className={styles.upcomingText}>
                  <span className={styles.upcomingTitle}>{entry.title}</span>
                  <span className={styles.upcomingMeta}>{formatUpcomingMeta(entry)}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>{CALENDAR_TEXTS.noUpcoming}</p>
        )}
      </Card>
    </aside>
  );
}
