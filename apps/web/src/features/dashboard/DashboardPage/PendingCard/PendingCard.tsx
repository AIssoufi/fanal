import { Card } from '@fanal/ui';

import type { PostResponse } from '../../../../api/types';
import { DEFAULT_TIME_ZONE } from '../../../../constants/locale';
import { PENDING_TEXTS } from '../../../review/constants/texts';
import { PendingPostCard } from '../../../review/PendingReviewsPage/PendingPostCard/PendingPostCard';
import { formatPendingCount } from '../../../review/utils/pending';
import { DASHBOARD_TEXTS } from '../../constants/texts';
import * as styles from './PendingCard.css';

/** Props of {@link PendingCard}. */
export interface PendingCardProps {
  /** Posts that wait for a review, the soonest planned first. Without posts, the card says so. */
  posts?: readonly PostResponse[];
  /**
   * IANA time zone of the user, the clock of the planned days.
   *
   * @default 'Europe/Paris'
   */
  timeZone?: string;
  /** Time of the display, in milliseconds since 1970: the current time by default. */
  now?: number;
  /** Called once the API approved a post, which then leaves the card. */
  onApproved?: () => void;
}

/**
 * « À valider » of the Dashboard mockup, for an admin: how many posts wait for a review, then each
 * one as on the screen of the posts to review, with « Valider », which approves it, and
 * « Relire », which opens its Review screen; « Tout est validé. Rien en attente. » without any.
 */
export function PendingCard({
  posts = [],
  timeZone = DEFAULT_TIME_ZONE,
  now,
  onApproved,
}: PendingCardProps) {
  return (
    <Card title={DASHBOARD_TEXTS.pendingTitle} meta={formatPendingCount(posts.length)}>
      {posts.length === 0 ? (
        <p className={styles.empty}>{PENDING_TEXTS.empty}</p>
      ) : (
        <ul className={styles.list}>
          {posts.map((post) => (
            <li key={post.id}>
              <PendingPostCard
                post={post}
                timeZone={timeZone}
                now={now}
                canApprove
                headingLevel={3}
                onApproved={onApproved}
              />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
