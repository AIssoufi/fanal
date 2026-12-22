import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ApiError } from '../../../../api/ApiError';
import { CONFLICT_STATUS, POSTS_QUERY_KEY } from '../../../../api/constants';
import { postQueryOptions, unschedulePost } from '../../../../api/posts';
import type { PostResponse } from '../../../../api/types';
import { useToast } from '../../../../hooks/useToast/useToast';
import { MOVE_TOAST_GROUP, MOVE_TOASTS } from '../../constants/moveTexts';
import { UNSCHEDULE_TOASTS } from '../../constants/unscheduleTexts';

/** End of « Annuler la programmation ». */
export type UnscheduleOutcome =
  | {
      /** The post is back in the drafts. */
      kind: 'unscheduled';
      /** The post, a draft at the same date. */
      post: PostResponse;
    }
  | {
      /** `tooLate` once the post is being sent or gone; `retry` when the same request may pass. */
      kind: 'tooLate' | 'retry';
      /** None: nothing changed. */
      post?: undefined;
    };

/** What {@link useUnschedulePost} gives the calendar. */
export interface UseUnschedulePostResult {
  /**
   * Takes a post back to the drafts. The success and the refusal show their toast; any other
   * failure is left to the caller, who keeps its dialog open.
   */
  unschedule: (postId: string) => Promise<UnscheduleOutcome>;
  /** Whether the request is on its way. */
  isUnscheduling: boolean;
}

/**
 * Takes a scheduled post of the calendar back to the drafts (`POST /posts/{post_id}/unschedule`),
 * with the toasts of the calendar, one at a time. The posts are read again after a success, and
 * after a refusal (409), which tells that the post is being sent or gone.
 *
 * The request fails at once while offline, rather than leaving later: the post may go out by then.
 *
 * @returns The action and whether it runs.
 */
export function useUnschedulePost(): UseUnschedulePostResult {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { mutateAsync, isPending } = useMutation({
    mutationFn: unschedulePost,
    networkMode: 'always',
  });

  /**
   * Takes a post back to the drafts and tells how it ended.
   *
   * @param postId Id of the post.
   * @returns How it ended.
   */
  async function unschedule(postId: string): Promise<UnscheduleOutcome> {
    try {
      const post = await mutateAsync(postId);
      queryClient.setQueryData(postQueryOptions(post.id).queryKey, post);
      void queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });
      showToast({ group: MOVE_TOAST_GROUP, message: UNSCHEDULE_TOASTS.done });
      return { kind: 'unscheduled', post };
    } catch (error) {
      const isTooLate = error instanceof ApiError && error.status === CONFLICT_STATUS;
      if (!isTooLate) {
        return { kind: 'retry' };
      }
      void queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });
      showToast({
        group: MOVE_TOAST_GROUP,
        tone: 'error',
        message: UNSCHEDULE_TOASTS.tooLate,
        actionLabel: MOVE_TOASTS.close,
        // The toast goes away with its action: there is nothing else to do.
        onAction: () => undefined,
      });
      return { kind: 'tooLate' };
    }
  }

  return { unschedule, isUnscheduling: isPending };
}
