import { Card, StatusPill } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { desktopOnly } from '../../../../styles/visibility.css';
import { formatUpcomingMeta } from '../../../calendar/utils/entries';
import { DASHBOARD_TEXTS } from '../../constants/texts';
import type { DashboardPost } from '../../types';
import { formatWeekDay } from '../../utils/dates';
import * as styles from './WeekCard.css';

/** Props of {@link WeekCard}. */
export interface WeekCardProps {
  /** Posts planned in the week ahead, whatever their state, in their order. */
  posts?: readonly DashboardPost[];
  /** Class added to the card, to place it in the page. */
  className?: string;
}

/**
 * « Cette semaine » of the Dashboard mockup: the posts planned in the seven days from today, each
 * with the box of its day, its title, its time and networks, and the pill of its state, and the
 * link to the whole calendar, which a tablet leaves out (TabletHome mockup).
 */
export function WeekCard({ posts = [], className }: WeekCardProps) {
  return (
    <Card
      title={DASHBOARD_TEXTS.thisWeek}
      className={className}
      meta={
        <Link to="/calendrier" className={`${styles.calendarLink} ${desktopOnly}`}>
          {DASHBOARD_TEXTS.wholeCalendar}
        </Link>
      }
    >
      {posts.length === 0 ? (
        <p className={styles.empty}>{DASHBOARD_TEXTS.noPostThisWeek}</p>
      ) : (
        <ul className={styles.list}>
          {posts.map((post) => {
            const day = formatWeekDay(post.date);
            return (
              <li key={post.id} className={styles.item}>
                <div className={styles.day}>
                  <span className={styles.weekday}>{day.weekday}</span>
                  <span className={styles.dayNumber}>{day.day}</span>
                </div>
                <div className={styles.texts}>
                  <span className={styles.title}>{post.title}</span>
                  <span className={styles.meta}>{formatUpcomingMeta(post)}</span>
                </div>
                <StatusPill status={post.status} className={styles.pill} />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
