import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';

import { placeInCalendars } from '../../../../api/calendar';
import { POSTS_QUERY_KEY } from '../../../../api/constants';
import { movePost } from '../../../../api/posts';
import type { PostResponse } from '../../../../api/types';
import { useToast } from '../../../../hooks/useToast/useToast';
import { useUserTimeZone } from '../../../../hooks/useUserTimeZone/useUserTimeZone';
import { toZonedDateTime } from '../../../../utils/timeZones';
import { MOVE_TOAST_GROUP, MOVE_TOASTS } from '../../constants/moveTexts';
import { getMoveFailure, isAhead, type MoveFailure } from '../../utils/move';
import { describeMove, describeUndoneMove } from '../../utils/moveSentences';

/** Parameters of the move of a post. */
export interface MoveParams {
  /** The post, as the user saw it. */
  post: PostResponse;
  /** Its new date, in ISO 8601. */
  scheduledAt: string;
}

/** End of a move that did not go through. */
interface FailedMove {
  /** Why the post did not move. */
  kind: MoveFailure;
  /** None: nothing moved. */
  post?: undefined;
}

/** End of a move. */
export type MoveOutcome =
  | {
      /** The post moved. */
      kind: 'moved';
      /** The post, at its new date. */
      post: PostResponse;
      /** Id of the toast that tells it, with « Annuler ». */
      toastId: string;
    }
  | FailedMove;

/** End of the request of a move, before any toast. */
type SentMove = Omit<Extract<MoveOutcome, { kind: 'moved' }>, 'toastId'> | FailedMove;

/** What {@link useMovePost} gives the calendar. */
export interface UseMovePostResult {
  /**
   * Moves a post. A move saved, and a post changed or gone out meanwhile, show their toast; a
   * date that has passed and a request that failed are left to the caller, who keeps what the
   * user typed.
   */
  move: (params: MoveParams) => Promise<MoveOutcome>;
  /** Whether a move is being saved. */
  isMoving: boolean;
}

/**
 * Moves a post of the calendar to another date (`POST /posts/{post_id}/move`), with the toasts of
 * the design package of 22 December 2026: the new date with « Annuler », which puts the former one
 * back, or why nothing moved. One such toast shows at a time. The calendars already read show the
 * post at its new date at once, then every list of posts is read again, as after a refusal that
 * tells that the post changed.
 *
 * A move fails at once while offline, rather than leaving later: its date may have passed by then.
 *
 * @returns The action and whether it runs.
 */
export function useMovePost(): UseMovePostResult {
  const queryClient = useQueryClient();
  const router = useRouter();
  const timeZone = useUserTimeZone();
  const { showToast } = useToast();
  const { mutateAsync, isPending } = useMutation({ mutationFn: movePost, networkMode: 'always' });

  /**
   * Sends a move, then reads the posts again unless the request itself failed.
   *
   * @param params The post and its new date.
   * @returns How it ended.
   */
  async function send({ post, scheduledAt }: MoveParams): Promise<SentMove> {
    try {
      const moved = await mutateAsync({
        postId: post.id,
        scheduledAt,
        seenScheduledAt: post.scheduled_at,
      });
      placeInCalendars({ queryClient, post: moved });
      void queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });
      return { kind: 'moved', post: moved };
    } catch (error) {
      const kind = getMoveFailure(error);
      const isPostChanged = kind === 'changed' || kind === 'sent';
      if (isPostChanged) {
        void queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });
      }
      return { kind };
    }
  }

  /**
   * Tells an error that leaves nothing to try again.
   *
   * @param message What happened.
   */
  function showFinalError(message: string) {
    showToast({
      group: MOVE_TOAST_GROUP,
      tone: 'error',
      message,
      actionLabel: MOVE_TOASTS.close,
      // The toast goes away with its action: there is nothing else to do.
      onAction: () => undefined,
    });
  }

  /**
   * Tells that the post changed or went out meanwhile; says nothing of the other failures.
   *
   * @param failure Why the move failed.
   */
  function showRefusal(failure: MoveFailure) {
    if (failure === 'changed') {
      showFinalError(MOVE_TOASTS.changed);
    }
    if (failure === 'sent') {
      showFinalError(MOVE_TOASTS.alreadySent);
    }
  }

  /**
   * Shows the week of a post put back, when the week on screen still details that post.
   *
   * @param post The post, back at its former date.
   */
  function followInWeek(post: PostResponse) {
    const { pathname, search } = router.state.location;
    const { vue, publication } = search as { vue?: unknown; publication?: unknown };
    const isDetailed = pathname === '/calendrier' && vue === 'semaine' && publication === post.id;
    const planned = toZonedDateTime({ value: post.scheduled_at, timeZone });
    if (isDetailed && planned) {
      void router.navigate({
        to: '/calendrier',
        search: { vue: 'semaine', jour: planned.date, publication: post.id },
      });
    }
  }

  /**
   * Puts a post back at its former date.
   *
   * @param params The post, moved, and its former date.
   */
  async function undo({ post, scheduledAt }: MoveParams): Promise<void> {
    if (!isAhead({ value: scheduledAt, now: new Date() })) {
      showFinalError(MOVE_TOASTS.undoTooLate);
      return;
    }
    const outcome = await send({ post, scheduledAt });
    if (outcome.kind === 'moved') {
      const message = describeUndoneMove({ post: outcome.post, timeZone, now: new Date() });
      showToast({ group: MOVE_TOAST_GROUP, message });
      followInWeek(outcome.post);
      return;
    }
    if (outcome.kind === 'past') {
      showFinalError(MOVE_TOASTS.undoTooLate);
      return;
    }
    if (outcome.kind === 'retry') {
      showToast({
        group: MOVE_TOAST_GROUP,
        tone: 'error',
        message: MOVE_TOASTS.failed,
        actionLabel: MOVE_TOASTS.retry,
        onAction: () => {
          void undo({ post, scheduledAt });
        },
      });
      return;
    }
    showRefusal(outcome.kind);
  }

  /**
   * Moves a post and tells how it ended.
   *
   * @param params The post and its new date.
   * @returns How it ended.
   */
  async function move({ post, scheduledAt }: MoveParams): Promise<MoveOutcome> {
    const outcome = await send({ post, scheduledAt });
    if (outcome.kind !== 'moved') {
      showRefusal(outcome.kind);
      return outcome;
    }
    const moved = outcome.post;
    const formerDate = post.scheduled_at;
    const message = describeMove({ post: moved, timeZone, now: new Date() });
    const undoAction =
      formerDate === null
        ? {}
        : {
            actionLabel: MOVE_TOASTS.undo,
            onAction: () => {
              void undo({ post: moved, scheduledAt: formerDate });
            },
          };
    const toastId = showToast({ group: MOVE_TOAST_GROUP, message, ...undoAction });
    return { ...outcome, toastId };
  }

  return { move, isMoving: isPending };
}
