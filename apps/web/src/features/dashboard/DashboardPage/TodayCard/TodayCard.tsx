import { Card } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { ResponsiveText } from '../../../../components/ResponsiveText/ResponsiveText';
import { desktopOnly } from '../../../../styles/visibility.css';
import { DASHBOARD_TEXTS } from '../../constants/texts';
import type { DashboardPost } from '../../types';
import { formatNetworkNames, formatScheduledCount, formatTodayMeta } from '../../utils/posts';
import { EDIT_LINK_CLASS_NAME } from './constants';
import * as styles from './TodayCard.css';

/** Class of "Modifier", the button of the mockup placed in its row. */
const EDIT_CLASS_NAME = [EDIT_LINK_CLASS_NAME, styles.edit, desktopOnly].join(' ');

/** Props of {@link TodayCard}. */
export interface TodayCardProps {
  /** Posts still to go out today, in their order. Without posts, the card says so. */
  posts?: readonly DashboardPost[];
  /** Whether the user may change posts, which shows "Modifier" on each one. */
  canEdit?: boolean;
  /** Class added to the card, to place it in the page. */
  className?: string;
}

/**
 * « Aujourd’hui » of the Dashboard mockup: the number of posts still to go out today, then each
 * one with its time, its title, its networks and its state, and "Modifier", which opens it in
 * the editor, for a user who may change posts. On a tablet, the posts go two by two, with their
 * networks only and without their number nor "Modifier" (TabletHome mockup); on a phone, without
 * the frame of the card (MobileHome mockup).
 */
export function TodayCard({ posts = [], canEdit = false, className }: TodayCardProps) {
  return (
    <Card
      title={DASHBOARD_TEXTS.todayTitle}
      meta={<span className={desktopOnly}>{formatScheduledCount(posts.length)}</span>}
      className={[styles.card, className].filter(Boolean).join(' ')}
    >
      {posts.length > 0 && (
        <ol className={styles.list}>
          {posts.map((post) => (
            <li key={post.id} className={styles.item}>
              <span className={styles.time}>{post.time}</span>
              <div className={styles.texts}>
                <span className={styles.title}>{post.title}</span>
                <span className={styles.meta}>
                  <ResponsiveText wide={formatTodayMeta(post)} compact={formatNetworkNames(post)} />
                </span>
              </div>
              {canEdit && (
                <Link
                  to="/publier/$postId"
                  params={{ postId: post.id }}
                  className={EDIT_CLASS_NAME}
                >
                  {DASHBOARD_TEXTS.edit}
                </Link>
              )}
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
