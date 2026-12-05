import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { POSTS_QUERY_KEY } from '../../../../api/constants';
import { postQueryOptions } from '../../../../api/posts';
import { cancelPostDecision } from '../../../../api/reviews';
import type { PostResponse } from '../../../../api/types';
import { useToast } from '../../../../hooks/useToast/useToast';
import { CANCEL_TEXTS, REVIEW_TEXTS } from '../../constants/texts';
import { isDecisionNotCancellable } from '../../utils/cancel';

/** Parameters of {@link useCancelDecision}. */
export interface UseCancelDecisionParams {
  /** Id of the post whose decision the admin cancels. */
  postId: string;
  /** Called once the API cancelled the decision, so that the screen forgets it. */
  onCancelled?: () => void;
}

/** What {@link useCancelDecision} gives to the Review screen. */
export interface CancelDecision {
  /** Whether the cancellation is on its way, to disable « Annuler ma décision ». */
  isCancelling: boolean;
  /** Whether the API refused it because the post moved since the decision: it is too late. */
  isRefused: boolean;
  /** Decisions cancelled on the screen, which gives the form a fresh start each time. */
  cancelCount: number;
  /** Sends the cancellation. */
  cancel: () => Promise<void>;
}

/**
 * Cancels the decision of the admin on a post, « Annuler ma décision » of the ReviewUndo mockup.
 * Once the API cancels it, the post of the cache is the one it answers, `onCancelled` hears of
 * it, a toast tells it, and the lists, the count of the navigation and the history read the API
 * again. When the post moved since the decision, the posts are read again before the screen tells
 * that it is too late, so that it tells why; when the API cannot be reached, an error toast offers
 * to try again.
 *
 * @param params The post and who hears of the cancellation.
 * @returns Whether a cancellation is on its way or was refused, how many succeeded, and how to
 *   send one.
 */
export function useCancelDecision({
  postId,
  onCancelled,
}: UseCancelDecisionParams): CancelDecision {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [isCancelling, setIsCancelling] = useState(false);
  const [isRefused, setIsRefused] = useState(false);
  const [cancelCount, setCancelCount] = useState(0);

  const cancel = useCallback(
    async function sendCancellation(): Promise<void> {
      setIsCancelling(true);
      let post: PostResponse | undefined;
      let isTooLate = false;
      try {
        post = await cancelPostDecision(postId);
      } catch (error) {
        isTooLate = isDecisionNotCancellable(error);
      }
      if (post) {
        queryClient.setQueryData(postQueryOptions(postId).queryKey, post);
        setIsCancelling(false);
        onCancelled?.();
        setCancelCount((count) => count + 1);
        showToast({ message: CANCEL_TEXTS.cancelled });
        await queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });
        return;
      }
      if (isTooLate) {
        await queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });
        setIsCancelling(false);
        setIsRefused(true);
        return;
      }
      setIsCancelling(false);
      showToast({
        tone: 'error',
        message: CANCEL_TEXTS.failed,
        actionLabel: REVIEW_TEXTS.retry,
        onAction: () => {
          void sendCancellation();
        },
      });
    },
    [postId, onCancelled, queryClient, showToast],
  );

  return { isCancelling, isRefused, cancelCount, cancel };
}
