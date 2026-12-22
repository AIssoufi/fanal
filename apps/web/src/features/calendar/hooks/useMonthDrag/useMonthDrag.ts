import { flushSync } from 'react-dom';

import type { PostResponse } from '../../../../api/types';
import { DRAG_TOASTS } from '../../constants/drag';
import type { CalendarDay } from '../../types';
import { describeDropDay, type DropDay, getDropDay } from '../../utils/drag';
import { checkMoveDate } from '../../utils/move';
import {
  type HeldOver,
  type PostDragParams,
  type PostDragResult,
  usePostDrag,
} from '../usePostDrag/usePostDrag';

/** Parameters of {@link useMonthDrag}. */
export interface UseMonthDragParams extends PostDragParams {
  /** Days that show: those of the grid of a month, or of the week of a phone. */
  days: readonly CalendarDay[];
  /**
   * Toast of a drop on a day of another month, which says how to get there.
   *
   * @default DRAG_TOASTS.otherMonth
   */
  otherMonthToast?: string;
  /** Asks for another time: that of the post has passed on the day aimed at. */
  onTimePast: (drop: { post: PostResponse; aimedDate: string }) => void;
}

/**
 * Drags a post of the month, or of the day of a phone, to another day, which keeps its time, from the design package of
 * 22 December 2026. The post drops on any day of the month shown from today on; a day that has
 * passed or that belongs to another month says why it does not take it. Held over an arrow of the
 * header, the post turns the month; when nothing moves in the end, the first month shows again.
 *
 * @param params The month, and what to do with a drop.
 * @returns The post held, what it aims at and how to start.
 */
export function useMonthDrag({
  days,
  otherMonthToast = DRAG_TOASTS.otherMonth,
  onDrop,
  onTimePast,
  ...params
}: UseMonthDragParams): PostDragResult<DropDay> {
  const { today, timeZone } = params;

  /**
   * Saves the post at the day it is dropped on, or asks for another time.
   *
   * @param over The post held and the day.
   */
  const take = ({ held: { post, origin }, target: { date } }: HeldOver<DropDay>) => {
    const check = checkMoveDate({ date, time: origin.time, timeZone, now: new Date() });
    if (check.scheduledAt === undefined) {
      // The post has the focus before the dialog opens, which gives it back once it closes.
      flushSync(putBack);
      onTimePast({ post, aimedDate: date });
      return;
    }
    letGo();
    onDrop({ post, scheduledAt: check.scheduledAt });
  };

  const { letGo, putBack, ...result } = usePostDrag<DropDay>({
    ...params,
    getTarget: ({ held, aim }) => {
      const day = days.find(({ date }) => date === aim.date);
      return day && getDropDay({ day, today, origin: held.origin, timeZone });
    },
    describeTarget: (dropDay) => describeDropDay({ dropDay, today }),
    getRefusalText: (dropDay) => {
      const isOtherMonth = dropDay.kind === 'refused' && dropDay.reason === 'otherMonth';
      return isOtherMonth ? otherMonthToast : DRAG_TOASTS.pastDay;
    },
    onTake: take,
  });

  return result;
}
