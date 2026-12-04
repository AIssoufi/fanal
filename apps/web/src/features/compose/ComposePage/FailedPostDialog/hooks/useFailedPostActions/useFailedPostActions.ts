import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';

import { POSTS_QUERY_KEY } from '../../../../../../api/constants';
import { postQueryOptions, retryPost, unschedulePost } from '../../../../../../api/posts';
import type { PostResponse } from '../../../../../../api/types';
import { isRefusalError } from '../../../../../../api/utils';
import { SENDING_AGAIN_POLL_MS } from '../../../../constants/failedPost';

/** Action of the failure screen: send the post again as it is, or change it. */
export type FailedPostAction = 'retry' | 'edit';

/** Why the last action failed. */
export interface FailedPostFailure {
  /** Action that failed. */
  action: FailedPostAction;
  /** Whether the API refused it for the state of the post (409 or 422). */
  isRefused: boolean;
}

/** Parameters of {@link useFailedPostActions}. */
export interface UseFailedPostActionsParams {
  /** Failed post of the screen; none while the screen is closed. */
  post: PostResponse | undefined;
  /** Called once « Modifier pour X » took the post back to the drafts. */
  onEdited?: () => void;
  /**
   * Wait between two reads of a post sent again, until the queue settles it, in milliseconds.
   * Tests shorten it.
   *
   * @default 5000
   */
  pollIntervalMs?: number;
}

/** What {@link useFailedPostActions} gives the screen. */
export interface UseFailedPostActionsResult {
  /** Post to show: the one of the screen, as the API last gave it. */
  post: PostResponse | undefined;
  /** Sends the post again as it is (« Réessayer tel quel »); resolves when it is done. */
  retry: () => Promise<void>;
  /** Takes the post back to the drafts to change it (« Modifier pour X »). */
  edit: () => Promise<void>;
  /** Why the last action failed, until the next one. */
  failure: FailedPostFailure | null;
}

/** Last failure, with the post that it belongs to. */
interface FailureState {
  /** Id of the post of the failure: another post starts without one. */
  postId: string;
  /** Why the action failed. */
  failure: FailedPostFailure;
}

/**
 * Gives the failure screen its post and its actions. « Réessayer tel quel » sends the post again
 * (`POST /posts/{post_id}/retry`); « Modifier pour X » takes it back to the drafts
 * (`POST /posts/{post_id}/unschedule`), then calls `onEdited`. Each answer goes into the cache,
 * so that the editor sees it too, and the lists are read again.
 *
 * A post sent again is scheduled until the queue settles it: the screen reads it again every 5
 * seconds until it is published or failed. A failed action leaves the post as it was and tells
 * why; a click during an action is ignored.
 *
 * @param params The post of the screen, what to do once it is a draft, and the wait between reads.
 * @returns The post to show, the actions and the last failure.
 */
export function useFailedPostActions({
  post,
  onEdited,
  pollIntervalMs = SENDING_AGAIN_POLL_MS,
}: UseFailedPostActionsParams): UseFailedPostActionsResult {
  const queryClient = useQueryClient();
  const [failureState, setFailureState] = useState<FailureState | null>(null);
  const isActingRef = useRef(false);
  const { data } = useQuery({
    ...postQueryOptions(post?.id ?? ''),
    enabled: post !== undefined,
    refetchInterval: (query) => (query.state.data?.status === 'scheduled' ? pollIntervalMs : false),
    throwOnError: false,
  });
  const isDataOfPost = post !== undefined && data?.id === post.id;
  const shown = isDataOfPost ? data : post;

  const act = useCallback(
    async (action: FailedPostAction): Promise<void> => {
      const isIdle = shown !== undefined && !isActingRef.current;
      if (!isIdle) {
        return;
      }
      isActingRef.current = true;
      try {
        const next =
          action === 'retry' ? await retryPost(shown.id) : await unschedulePost(shown.id);
        queryClient.setQueryData(postQueryOptions(next.id).queryKey, next);
        void queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });
        setFailureState(null);
        if (action === 'edit') {
          onEdited?.();
        }
      } catch (error) {
        setFailureState({
          postId: shown.id,
          failure: { action, isRefused: isRefusalError(error) },
        });
      } finally {
        isActingRef.current = false;
      }
    },
    [onEdited, queryClient, shown],
  );

  const retry = useCallback(() => act('retry'), [act]);
  const edit = useCallback(() => act('edit'), [act]);
  const isFailureOfPost = failureState !== null && failureState.postId === shown?.id;

  return { post: shown, retry, edit, failure: isFailureOfPost ? failureState.failure : null };
}
