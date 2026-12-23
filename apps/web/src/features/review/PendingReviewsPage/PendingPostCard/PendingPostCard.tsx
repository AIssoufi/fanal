import { Button, buttonRecipe } from '@fanal/ui';
import { Link } from '@tanstack/react-router';
import { useId } from 'react';

import type { PostResponse } from '../../../../api/types';
import { Avatar } from '../../../../components/Avatar/Avatar';
import { ResponsiveText } from '../../../../components/ResponsiveText/ResponsiveText';
import { DEFAULT_TIME_ZONE } from '../../../../constants/locale';
import { desktopOnly } from '../../../../styles/visibility.css';
import { namePost } from '../../../../utils/posts';
import { PENDING_TEXTS } from '../../constants/texts';
import { useReviewDecision } from '../../hooks/useReviewDecision/useReviewDecision';
import { formatCompactPendingLine, formatPendingLine } from '../../utils/pending';
import { SUBSECTION_LEVEL } from './constants';
import * as styles from './PendingPostCard.css';
import type { PendingHeadingLevel } from './types';

/** Class of « Relire », a link drawn as the secondary button of the mockup. */
const REVIEW_CLASS_NAME = `${buttonRecipe({ variant: 'secondary' })} ${styles.action}`;

/** Props of {@link PendingPostCard}. */
export interface PendingPostCardProps {
  /** Post that waits for a review; the card renders nothing without one. */
  post?: PostResponse;
  /**
   * IANA time zone of the user, the clock of the planned day.
   *
   * @default 'Europe/Paris'
   */
  timeZone?: string;
  /** Time of the display, in milliseconds since 1970: the current time by default. */
  now?: number;
  /**
   * Whether the user approves posts, an admin: without it, the card offers « Relire » alone.
   *
   * @default false
   */
  canApprove?: boolean;
  /** Called once the API approved the post, which then leaves the list. */
  onApproved?: () => void;
  /**
   * Level of the name of the post: `2` in the list of the posts to review, right under the page
   * title, `3` in the « À valider » card of the dashboard, under the title of the card.
   *
   * @default 2
   */
  headingLevel?: PendingHeadingLevel;
}

/**
 * A post that waits for a review, from the « À valider » card of the Dashboard mockup: the
 * initials and the name of its author, its name, when and where it goes out, then « Valider »,
 * which approves it without a comment, and « Relire », which opens its Review screen. Both name
 * the post to screen readers, since the list repeats them. Once approved, the card goes away
 * before the list is read again.
 *
 * On a tablet or a phone, the card leaves the initials out, writes a shorter line (« Hugo Martin ·
 * 10 déc. · 3 comptes ») and spreads its buttons, as in the TabletHome and MobileHome mockups.
 */
export function PendingPostCard({
  post,
  timeZone = DEFAULT_TIME_ZONE,
  now,
  canApprove = false,
  onApproved,
  headingLevel = 2,
}: PendingPostCardProps) {
  const titleId = useId();
  const decision = useReviewDecision({
    postId: post?.id ?? '',
    submitterName: post?.author?.name,
    onDecided: onApproved,
  });
  const isGone = post === undefined || decision.verdict !== undefined;
  if (isGone) {
    return null;
  }
  const lineParams = { post, timeZone, now: now ?? new Date().getTime() };
  const line = formatPendingLine(lineParams);
  const compactLine = formatCompactPendingLine(lineParams);
  const Heading = headingLevel === SUBSECTION_LEVEL ? 'h3' : 'h2';

  return (
    <article className={styles.card} aria-labelledby={titleId}>
      <div className={styles.head}>
        {post.author && (
          <Avatar name={post.author.name} size="sm" tone="tint" className={desktopOnly} />
        )}
        <div className={styles.text}>
          <Heading id={titleId} className={styles.title}>
            {namePost(post)}
          </Heading>
          {line !== '' && (
            <p className={styles.line}>
              <ResponsiveText wide={line} compact={compactLine} />
            </p>
          )}
        </div>
      </div>
      <div className={styles.actions}>
        {canApprove && (
          <Button
            variant="primary"
            className={styles.action}
            aria-describedby={titleId}
            disabled={decision.isDeciding}
            onClick={() => void decision.decide({ verdict: 'approved', comment: '' })}
          >
            {PENDING_TEXTS.approve}
          </Button>
        )}
        <Link
          to="/validation"
          search={{ publication: post.id }}
          className={REVIEW_CLASS_NAME}
          aria-describedby={titleId}
        >
          {PENDING_TEXTS.review}
        </Link>
      </div>
    </article>
  );
}
