import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';

import { ApiError } from '../../../../../../api/ApiError';
import {
  CONFLICT_STATUS,
  POSTS_QUERY_KEY,
  UNPROCESSABLE_STATUS,
} from '../../../../../../api/constants';
import { postQueryOptions, schedulePost, unschedulePost } from '../../../../../../api/posts';
import type { PostResponse } from '../../../../../../api/types';

/** What the button of the dialog does: take the post back to the drafts, or schedule it again. */
export type ScheduleSwitchAction = 'unschedule' | 'reschedule';

/** Why the last switch failed. */
export interface ScheduleSwitchFailure {
  /** Switch that failed. */
  action: ScheduleSwitchAction;
  /**
   * Whether the API refused it for the state of the post (409 or 422), so that trying again as it
   * is would not help; otherwise the API or the network failed.
   */
  isRefused: boolean;
}

/** What {@link useScheduleSwitch} gives the dialog. */
export interface UseScheduleSwitchResult {
  /** Post to show: the one sent, or as the last switch left it. */
  post: PostResponse | undefined;
  /** What the button does now, from the status of the post. */
  action: ScheduleSwitchAction;
  /** Takes the post back to the drafts, or schedules it again; resolves when it is done. */
  switchSchedule: () => Promise<void>;
  /** Why the last switch failed, until the next one. */
  failure: ScheduleSwitchFailure | null;
}

/** State of the switches of one sent post. */
interface SwitchState {
  /** Post sent, which the state belongs to: a new sending starts over. */
  source: PostResponse;
  /** Post as the last switch that succeeded left it. */
  current: PostResponse;
  /** Why the last switch failed, if it did. */
  failure: ScheduleSwitchFailure | null;
}

/** Statuses of the answers that refuse a switch for the state of the post. */
const REFUSAL_STATUSES: readonly number[] = [CONFLICT_STATUS, UNPROCESSABLE_STATUS];

/**
 * Tells whether the API refused a switch for the state of the post, such as a post that already
 * went out (409) or a draft whose planned date has passed (422).
 *
 * @param error Error of the request.
 * @returns Whether it is such a refusal.
 */
function isRefusal(error: unknown): boolean {
  return error instanceof ApiError && REFUSAL_STATUSES.includes(error.status);
}

/**
 * Switches the post of the Scheduled dialog between scheduled and back in the drafts, as
 * « Annuler la programmation » and « Reprogrammer » do (`POST /posts/{post_id}/unschedule`, then
 * `POST /posts/{post_id}/schedule`). The post keeps its date, so that « Reprogrammer » schedules
 * it for the same time. Each switch updates the post in the cache and reads the lists again.
 *
 * A switch that fails leaves the post as it was and tells why; a click during a switch is
 * ignored. A new post sent starts over, without the switches of the previous one.
 *
 * @param post Post that the dialog shows, as the API sent it; none while the dialog is closed.
 * @returns The post to show, what the button does, how to switch and the last failure.
 */
export function useScheduleSwitch(post: PostResponse | undefined): UseScheduleSwitchResult {
  const queryClient = useQueryClient();
  const [state, setState] = useState<SwitchState | null>(null);
  const isSwitchingRef = useRef(false);
  const isStateOfPost = state !== null && state.source === post;
  const shown = isStateOfPost ? state.current : post;
  const action: ScheduleSwitchAction = shown?.status === 'draft' ? 'reschedule' : 'unschedule';

  const switchSchedule = useCallback(async (): Promise<void> => {
    const isIdle = shown !== undefined && post !== undefined && !isSwitchingRef.current;
    if (!isIdle) {
      return;
    }
    isSwitchingRef.current = true;
    try {
      const next =
        action === 'unschedule' ? await unschedulePost(shown.id) : await schedulePost(shown.id);
      queryClient.setQueryData(postQueryOptions(next.id).queryKey, next);
      void queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });
      setState({ source: post, current: next, failure: null });
    } catch (error) {
      setState({ source: post, current: shown, failure: { action, isRefused: isRefusal(error) } });
    } finally {
      isSwitchingRef.current = false;
    }
  }, [action, post, queryClient, shown]);

  return {
    post: shown,
    action,
    switchSchedule,
    failure: isStateOfPost ? state.failure : null,
  };
}
