import { useQuery } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';

import { pendingPostsQueryOptions } from '../../../api/reviews';
import { PageHeader } from '../../../components/PageHeader/PageHeader';
import { useCanReviewPosts } from '../../../hooks/useCanReviewPosts/useCanReviewPosts';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { useToast } from '../../../hooks/useToast/useToast';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import { PENDING_TEXTS } from '../constants/texts';
import { formatPendingCount } from '../utils/pending';
import { PendingPostCard } from './PendingPostCard/PendingPostCard';
import * as styles from './PendingReviewsPage.css';

/**
 * Page of `/validation` without a post: the posts that wait for a review, the soonest planned
 * first, each as in the « À valider » card of the Dashboard mockup, with how many there are, or
 * « Tout est validé. Rien en attente. ». An admin approves a post from its card: a toast says
 * « Publication validée » and the focus goes back to the title, since the post leaves the list.
 * « Relire » opens the Review screen of the post. Other members read the list without « Valider ».
 *
 * The route loads the list before the page shows; while the session expired dialog is open, the
 * page waits without a list, then reads it once the user signs in again.
 */
export function PendingReviewsPage() {
  useDocumentTitle(PAGES.review.documentTitle);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const hasSession = useHasSession();
  const { data } = useQuery({ ...pendingPostsQueryOptions(), enabled: hasSession });
  const timeZone = useUserTimeZone();
  const canApprove = useCanReviewPosts();
  const { showToast } = useToast();
  const handleApproved = useCallback(() => {
    showToast({ message: PENDING_TEXTS.approved });
    titleRef.current?.focus();
  }, [showToast]);
  const posts = data?.items;
  const now = new Date().getTime();

  return (
    <div className={styles.page}>
      <PageHeader title={PAGES.review.title} titleRef={titleRef} />
      <p role="status" className={styles.count}>
        {posts && formatPendingCount(posts.length)}
      </p>
      {posts && posts.length > 0 && (
        <ul className={styles.list}>
          {posts.map((post) => (
            <li key={post.id} className={styles.item}>
              <PendingPostCard
                post={post}
                timeZone={timeZone}
                now={now}
                canApprove={canApprove}
                onApproved={handleApproved}
              />
            </li>
          ))}
        </ul>
      )}
      {posts?.length === 0 && <p className={styles.empty}>{PENDING_TEXTS.empty}</p>}
    </div>
  );
}
