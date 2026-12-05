import { Card } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { DASHBOARD_TEXTS } from '../../constants/texts';
import type { DashboardPost } from '../../types';
import { formatScheduledCount, formatTodayMeta } from '../../utils/posts';
import { EDIT_LINK_CLASS_NAME } from './constants';
import * as styles from './TodayCard.css';

/** Class of "Modifier", the button of the mockup placed in its row. */
const EDIT_CLASS_NAME = [EDIT_LINK_CLASS_NAME, styles.edit].join(' ');

/** Props of {@link TodayCard}. */
export interface TodayCardProps {
  /** Posts still to go out today, in their order. Without posts, the card says so. */
  posts?: readonly DashboardPost[];
  /** Whether the user may change posts, which shows "Modifier" on each one. */
  canEdit?: boolean;
}

/**
 * « Aujourd’hui » of the Dashboard mockup: the number of posts still to go out today, then each
 * one with its time, its title, its networks and its state, and "Modifier", which opens it in
 * the editor, for a user who may change posts.
 */
export function TodayCard({ posts = [], canEdit = false }: TodayCardProps) {
  return (
    <Card title={DASHBOARD_TEXTS.todayTitle} meta={formatScheduledCount(posts.length)}>
      {posts.length > 0 && (
        <ol className={styles.list}>
          {posts.map((post) => (
            <li key={post.id} className={styles.item}>
              <span className={styles.time}>{post.time}</span>
              <div className={styles.texts}>
                <span className={styles.title}>{post.title}</span>
                <span className={styles.meta}>{formatTodayMeta(post)}</span>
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
