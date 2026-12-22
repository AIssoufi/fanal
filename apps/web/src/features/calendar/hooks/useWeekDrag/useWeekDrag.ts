import { flushSync } from 'react-dom';

import type { PostResponse } from '../../../../api/types';
import { toZonedDateTime } from '../../../../utils/timeZones';
import { DRAG_TOASTS } from '../../constants/drag';
import { checkMoveDate } from '../../utils/move';
import { describeDropSlot, type DropSlot, getDropSlot } from '../../utils/weekDrag';
import {
  type HeldOver,
  type PostDragParams,
  type PostDragResult,
  usePostDrag,
} from '../usePostDrag/usePostDrag';

/** A post dropped on a row out of the hours, which holds no exact time. */
export interface TimelessDrop {
  /** The post, back at its place. */
  post: PostResponse;
  /** Day of the row, `YYYY-MM-DD`. */
  aimedDate: string;
  /** Whether the time of the post is still ahead on that day. */
  isTimeAhead: boolean;
}

/** Parameters of {@link useWeekDrag}. */
export interface UseWeekDragParams extends PostDragParams {
  /** Asks for the time of a post dropped on « Avant 8 h » or « Après 19 h ». */
  onTimeless: (drop: TimelessDrop) => void;
}

/**
 * Drags a post of the week to another day and another time, from the design package of 22 December
 * 2026. In the hours, the time follows the top of the card by steps of 15 minutes, and the post
 * keeps its own at its place; a slot already taken takes the post too, one that has passed says so. A row out of the hours, when the week shows
 * it, asks for the time in the dialog. Held over an arrow of the header, the post turns the week;
 * when nothing moves in the end, the first week shows again.
 *
 * @param params The week, and what to do with a drop.
 * @returns The post held, what it aims at and how to start.
 */
export function useWeekDrag({
  onDrop,
  onTimeless,
  ...params
}: UseWeekDragParams): PostDragResult<DropSlot> {
  const { today, timeZone } = params;

  /**
   * Saves the post at the slot it is dropped on, or asks for its time.
   *
   * @param over The post held and the place.
   */
  const take = ({ held: { post, origin }, target }: HeldOver<DropSlot>) => {
    const { date, time = origin.time } = target;
    const { scheduledAt } = checkMoveDate({ date, time, timeZone, now: new Date() });
    if (target.row !== 'hours') {
      // The post has the focus before the dialog opens, which gives it back once it closes.
      flushSync(putBack);
      onTimeless({ post, aimedDate: date, isTimeAhead: scheduledAt !== undefined });
      return;
    }
    if (scheduledAt === undefined) {
      putBack();
      return;
    }
    letGo();
    onDrop({ post, scheduledAt });
  };

  const { letGo, putBack, ...result } = usePostDrag<DropSlot>({
    ...params,
    getTarget: ({ held, aim: { date, row, time } }) => {
      if (date === undefined || row === undefined) {
        return undefined;
      }
      const now = toZonedDateTime({ value: new Date().toISOString(), timeZone });
      return getDropSlot({ date, row, time, origin: held.origin, now });
    },
    describeTarget: (slot) => describeDropSlot({ slot, today }),
    getRefusalText: () => DRAG_TOASTS.pastTime,
    onTake: take,
  });

  return result;
}
