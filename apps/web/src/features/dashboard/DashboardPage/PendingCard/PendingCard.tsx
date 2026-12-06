import { Card } from '@fanal/ui';

import type { PostResponse } from '../../../../api/types';
import { ResponsiveText } from '../../../../components/ResponsiveText/ResponsiveText';
import { DEFAULT_TIME_ZONE } from '../../../../constants/locale';
import { belowDesktopOnly, desktopOnly } from '../../../../styles/visibility.css';
import { PENDING_TEXTS } from '../../../review/constants/texts';
import { formatCount } from '../../../stats/utils/figures';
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
  /** Class added to the card, to place it in the page. */
  className?: string;
}

/**
 * « À valider » of the Dashboard mockup, for an admin: how many posts wait for a review, then each
 * one as on the screen of the posts to review, with « Valider », which approves it, and
 * « Relire », which opens its Review screen; « Tout est validé. Rien en attente. » without any.
 *
 * On a tablet or a phone, a section without the frame of a card, « À valider · 2 », whose posts go
 * two by two on a tablet, and « À valider » alone above « Tout est validé. » without any
 * (TabletHome and MobileHome mockups, `docs/maquettes/textes.md`).
 */
export function PendingCard({
  posts = [],
  timeZone = DEFAULT_TIME_ZONE,
  now,
  onApproved,
  className,
}: PendingCardProps) {
  // « À valider » alone on a tablet or a phone without posts: « Tout est validé. » says it.
  const hasPosts = posts.length > 0;

  return (
    <Card
      title={DASHBOARD_TEXTS.pendingTitle}
      className={[styles.card, className].filter(Boolean).join(' ')}
      meta={
        <>
          <span className={desktopOnly}>{formatPendingCount(posts.length)}</span>
          {hasPosts && (
            <span className={`${styles.compactCount} ${belowDesktopOnly}`}>
              {`${DASHBOARD_TEXTS.countSeparator}${formatCount(posts.length)}`}
            </span>
          )}
        </>
      }
    >
      {!hasPosts ? (
        <p className={styles.empty}>
          <ResponsiveText wide={PENDING_TEXTS.empty} compact={DASHBOARD_TEXTS.allApproved} />
        </p>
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
