import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { postQueryOptions } from '../../../api/posts';
import { postHistoryQueryOptions } from '../../../api/reviews';
import { PostPreview } from '../../../components/PostPreview/PostPreview';
import { useCanReviewPosts } from '../../../hooks/useCanReviewPosts/useCanReviewPosts';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import { getFirstName } from '../../../utils/names';
import { namePost } from '../../../utils/posts';
import { toZonedDateTime } from '../../../utils/timeZones';
import { REVIEW_TEXTS } from '../constants/texts';
import { getCancelRefusal } from '../utils/cancel';
import { formatPlannedOn } from '../utils/dates';
import {
  findSubmission,
  formatSubmissionLine,
  getCancellableVerdict,
  getSubmitterName,
  toHistoryLine,
} from '../utils/history';
import { DecisionCard } from './DecisionCard/DecisionCard';
import { HistoryCard } from './HistoryCard/HistoryCard';
import { useCancelDecision } from '../hooks/useCancelDecision/useCancelDecision';
import { useReviewDecision } from '../hooks/useReviewDecision/useReviewDecision';
import { ReviewHeader } from './ReviewHeader/ReviewHeader';
import * as styles from './ReviewPage.css';
import { SubmittedPost } from './SubmittedPost/SubmittedPost';

/** Props of {@link ReviewPage}. */
export interface ReviewPageProps {
  /** Id of the post to review, from `?publication=` of the address; none shows an empty screen. */
  postId?: string;
}

/**
 * Review screen of a post, from the Review mockup (`/validation?publication=<id>`): the post with
 * who submitted it and when it goes out, its history, and for an admin the decision on a post
 * that waits: « Valider et programmer » or « Demander des modifications » with a comment for its
 * author. Once decided, the card tells what happens next, and the admin who decided may
 * « Annuler ma décision » (ReviewUndo mockup) while the history allows it, also on a screen opened
 * again later: the post waits again, under an empty form. « Voir l’aperçu par réseau » opens the
 * full preview, « Retour à la validation » closes it.
 *
 * Every member reads the screen, the decision aside: a post that waits for no review, or a
 * member who is not an admin, sees the post and its history alone. The route reads the post and
 * its history before the screen shows; a post of no one shows the not found page.
 */
export function ReviewPage({ postId = '' }: ReviewPageProps) {
  useDocumentTitle(PAGES.reviewPost.documentTitle);
  const hasSession = useHasSession();
  const timeZone = useUserTimeZone();
  const canReview = useCanReviewPosts();
  const isReadable = hasSession && postId !== '';
  const { data: post } = useQuery({ ...postQueryOptions(postId), enabled: isReadable });
  const { data: history } = useQuery({
    ...postHistoryQueryOptions(postId),
    enabled: isReadable,
    throwOnError: false,
  });
  const items = history?.items;
  const submitterName = getSubmitterName({ items, author: post?.author });
  const savedVerdict = getCancellableVerdict({
    items,
    canCancel: history?.can_cancel_decision,
    status: post?.status,
  });
  const decision = useReviewDecision({ postId, submitterName, savedVerdict });
  const cancellation = useCancelDecision({ postId, onCancelled: decision.forget });
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const now = new Date().getTime();

  const firstName = getFirstName(submitterName);
  const isPending = post?.status === 'pending_review';
  const { verdict } = decision;
  const showsDecision = canReview && (isPending || verdict !== undefined);
  const planned = toZonedDateTime({ value: post?.scheduled_at, timeZone });
  const isTooLate = cancellation.isRefused && verdict !== undefined;
  const refusal = isTooLate
    ? getCancelRefusal({ verdict, scheduledAt: post?.scheduled_at, submitterName, now })
    : undefined;

  return (
    <div className={styles.page}>
      <ReviewHeader
        title={post ? namePost(post) : ''}
        status={post?.status}
        line={formatSubmissionLine({
          submission: findSubmission(items),
          scheduledAt: post?.scheduled_at,
          timeZone,
          now,
        })}
      />
      <div className={styles.columns}>
        <div className={styles.main}>
          <SubmittedPost
            post={post}
            onPreview={() => {
              setIsPreviewOpen(true);
            }}
          />
        </div>
        <div className={styles.aside}>
          {showsDecision && (
            <DecisionCard
              key={cancellation.cancelCount}
              firstName={firstName}
              plannedOn={formatPlannedOn({ value: post?.scheduled_at, timeZone, now })}
              verdict={verdict}
              isDeciding={decision.isDeciding}
              isCommentRefused={decision.isCommentRefused}
              onApprove={(comment) => {
                void decision.decide({ verdict: 'approved', comment });
              }}
              onRequestChanges={(comment) => {
                void decision.decide({ verdict: 'changes_requested', comment });
              }}
              canCancel={history?.can_cancel_decision === true}
              isCancelling={cancellation.isCancelling}
              refusal={refusal}
              postId={postId}
              isReopened={cancellation.cancelCount > 0}
              isSaved={decision.isSaved}
              onCancel={() => {
                void cancellation.cancel();
              }}
            />
          )}
          <HistoryCard lines={items?.map((event) => toHistoryLine({ event, timeZone, now }))} />
        </div>
      </div>
      <PostPreview
        open={isPreviewOpen}
        onClose={() => {
          setIsPreviewOpen(false);
        }}
        backLabel={REVIEW_TEXTS.backToReview}
        post={post}
        date={planned?.date}
        time={planned?.time}
      />
    </div>
  );
}
