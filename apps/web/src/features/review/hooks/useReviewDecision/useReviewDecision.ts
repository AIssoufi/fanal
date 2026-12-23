import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { POSTS_QUERY_KEY } from '../../../../api/constants';
import { postQueryOptions } from '../../../../api/posts';
import { approvePost, requestPostChanges } from '../../../../api/reviews';
import type { PostResponse } from '../../../../api/types';
import { useToast } from '../../../../hooks/useToast/useToast';
import { DECISION_OUTCOMES } from '../../constants/decision';
import { REVIEW_TEXTS } from '../../constants/texts';
import type { DecisionOutcome, ReviewVerdict } from '../../types';
import { toDecisionOutcome } from '../../utils/decision';
import { getInfoMessage } from './utils';

/** Parameters of {@link useReviewDecision}. */
export interface UseReviewDecisionParams {
  /** Id of the post that waits for a review. */
  postId: string;
  /**
   * Name of the member who submitted the post, whom the message of a past date names; none
   * once they deleted their account.
   */
  submitterName?: string;
  /**
   * Called once the API took a decision, with that decision, before the lists read the API again:
   * the list of the posts to review tells it and moves the focus, since the post leaves it.
   */
  onDecided?: (verdict: ReviewVerdict) => void;
  /**
   * Decision taken earlier that the admin may still cancel, from the history: the screen shows it
   * from the start, until « Annuler ma décision » forgets it. None by default.
   */
  savedVerdict?: ReviewVerdict;
}

/** Decision to send: approve the post or ask for changes, with the comment of the admin. */
export interface DecisionRequest {
  /** Decision of the admin. */
  verdict: ReviewVerdict;
  /** Comment for the member who submitted the post, as typed. */
  comment: string;
}

/** What {@link useReviewDecision} gives to the Review screen and to the posts to review. */
export interface ReviewDecision {
  /** Decision that the API took on this screen or earlier, or `undefined` until one. */
  verdict: ReviewVerdict | undefined;
  /** Whether that decision is the one of the history, taken before the screen opened. */
  isSaved: boolean;
  /** Whether a decision is on its way, to disable the buttons that send it. */
  isDeciding: boolean;
  /** Whether the API refused the comment of the last decision, which the card asks again. */
  isCommentRefused: boolean;
  /** Sends a decision. */
  decide: (request: DecisionRequest) => Promise<void>;
  /** Forgets the decision taken, once « Annuler ma décision » cancelled it: the form comes back. */
  forget: () => void;
}

/**
 * Approves a post that waits for a review or asks for changes, from the Review screen or the list
 * of the posts to review. Once the API takes the decision, the post of the cache is the one it
 * answers, `onDecided` hears of it, the lists, the calendar and the history read the API again,
 * and the screen shows the decision, until it forgets it once cancelled. A post decided meanwhile
 * by another admin, or that cannot go out as it is, reads the API again under a short message that
 * tells why; a refused comment is asked again; when the API cannot be reached, an error toast
 * offers to try again.
 *
 * @param params The post to decide on, and who hears of the decision.
 * @returns The decision taken, whether one is on its way, and how to send one.
 */
export function useReviewDecision({
  postId,
  submitterName,
  onDecided,
  savedVerdict,
}: UseReviewDecisionParams): ReviewDecision {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  // Read once: a cancelled decision leaves the history later, and must not come back meanwhile.
  const [verdict, setVerdict] = useState<ReviewVerdict | undefined>(savedVerdict);
  const [isSaved, setIsSaved] = useState(savedVerdict !== undefined);
  const [isDeciding, setIsDeciding] = useState(false);
  const [isCommentRefused, setIsCommentRefused] = useState(false);

  const decide = useCallback(
    async function sendDecision(request: DecisionRequest): Promise<void> {
      setIsDeciding(true);
      setIsCommentRefused(false);
      const send = request.verdict === 'approved' ? approvePost : requestPostChanges;
      let post: PostResponse | undefined;
      let outcome: DecisionOutcome = DECISION_OUTCOMES.failed;
      try {
        post = await send({ postId, comment: request.comment });
      } catch (error) {
        outcome = toDecisionOutcome(error);
      }
      setIsDeciding(false);
      if (post) {
        queryClient.setQueryData(postQueryOptions(postId).queryKey, post);
        setVerdict(request.verdict);
        setIsSaved(false);
        onDecided?.(request.verdict);
        await queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });
        return;
      }
      if (outcome === DECISION_OUTCOMES.commentRefused) {
        setIsCommentRefused(true);
        return;
      }
      const message = getInfoMessage({ outcome, submitterName });
      if (message === undefined) {
        showToast({
          tone: 'error',
          message: REVIEW_TEXTS.failed,
          actionLabel: REVIEW_TEXTS.retry,
          onAction: () => {
            void sendDecision(request);
          },
        });
        return;
      }
      await queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });
      showToast({ message });
    },
    [postId, submitterName, onDecided, queryClient, showToast],
  );

  const forget = useCallback(() => {
    setVerdict(undefined);
    setIsSaved(false);
  }, []);

  return { verdict, isSaved, isDeciding, isCommentRefused, decide, forget };
}
