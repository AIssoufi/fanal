import { type RefObject, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import type { PostResponse } from '../../../../api/types';
import { useToast } from '../../../../hooks/useToast/useToast';
import { toZonedDateTime, type ZonedDateTime } from '../../../../utils/timeZones';
import { DRAG_TEXTS, DRAG_TOASTS } from '../../constants/drag';
import { MOVE_TOAST_GROUP } from '../../constants/moveTexts';
import type { ArrowDirection, CalendarDay, CalendarEntry } from '../../types';
import {
  describeDropDay,
  describeLift,
  type DropDay,
  getDragRefusalText,
  getDropDay,
  type PostMove,
} from '../../utils/drag';
import { checkMoveDate } from '../../utils/move';
import { useArrowHold } from '../useArrowHold/useArrowHold';
import { type DragPoint, type PressParams, usePointerDrag } from '../usePointerDrag/usePointerDrag';
import { type SettledPost, useSettledPost } from '../useSettledPost/useSettledPost';
import { findPostLink } from '../useSettledPost/utils';
import { type Aim, readAim } from './utils';

/** Parameters of {@link useMonthDrag}. */
export interface UseMonthDragParams {
  /** Posts of the month, those being saved at their new date. */
  posts: readonly PostResponse[];
  /** The same posts, as the calendar draws them. */
  entries: readonly CalendarEntry[];
  /** Days of the grid. */
  days: readonly CalendarDay[];
  /** The day it is, `YYYY-MM-DD`. */
  today: string;
  /** IANA time zone of the user. */
  timeZone: string;
  /** Ids of the posts being saved, which cannot be held again. */
  savingIds: ReadonlySet<string>;
  /** Shows the month before or after. */
  onTurn: (arrow: ArrowDirection) => void;
  /** Shows again the month where the post was held, since nothing moved. */
  onPutBack: () => void;
  /** Saves the new date of a post. */
  onDrop: (move: PostMove) => void;
  /** Asks for another time: that of the post has passed on the day aimed at. */
  onTimePast: (drop: { post: PostResponse; aimedDate: string }) => void;
}

/** A post held over the month. */
export interface HeldPost {
  /** The post, as the user saw it. */
  post: PostResponse;
  /** The same post, as the calendar draws it. */
  entry: CalendarEntry;
  /** Its date, on the clock of the user. */
  origin: ZonedDateTime;
  /** Where its card was when it was pressed. */
  card: DOMRect;
  /** Point where it was pressed. */
  start: DragPoint;
}

/** What {@link useMonthDrag} gives the calendar. */
export interface UseMonthDragResult {
  /** The post held, if any. */
  held: HeldPost | undefined;
  /** Ref of the layer of the post held. */
  layerRef: RefObject<HTMLDivElement | null>;
  /** Ref of its card, which follows the pointer. */
  cardRef: RefObject<HTMLDivElement | null>;
  /** The day aimed at, if any. */
  dropDay: DropDay | undefined;
  /** The arrow of the header aimed at, if any. */
  arrow: ArrowDirection | undefined;
  /** What screen readers say of the gesture. */
  announcement: string;
  /** To call when the link of a post, by its id, is pressed. */
  press: (press: PressParams<string>) => void;
  /** Shows a post at its place, with the focus. */
  settle: (settled: SettledPost) => void;
}

/** Nothing under the pointer. */
const NO_AIM: Aim = {};

/**
 * Drags a post of the month to another day, which keeps its time, from the design package of
 * 22 December 2026. The post drops on any day of the month shown from today on; a day that has
 * passed or that belongs to another month says why it does not take it. Held over an arrow of the
 * header, the post turns the month; when nothing moves in the end, the first month shows again. A post that may not move is not held, and a toast says why.
 *
 * @param params The month, and what to do with a drop.
 * @returns The post held, what it aims at and how to start.
 */
export function useMonthDrag({
  posts,
  entries,
  days,
  today,
  timeZone,
  savingIds,
  onTurn,
  onPutBack,
  onDrop,
  onTimePast,
}: UseMonthDragParams): UseMonthDragResult {
  const { showToast } = useToast();
  const [held, setHeld] = useState<HeldPost>();
  const [aim, setAim] = useState(NO_AIM);
  const [hasLeftOwnDay, setHasLeftOwnDay] = useState(false);
  const [isAbandoned, setIsAbandoned] = useState(false);
  const layerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const settle = useSettledPost();
  useArrowHold({ arrow: aim.arrow, onTurn });

  /**
   * Tells what a day of the grid does with the post held.
   *
   * @param date The day under the pointer, if any.
   * @returns Whether it takes the post, or `undefined` without a day or a post.
   */
  const readDropDay = (date: string | undefined): DropDay | undefined => {
    const day = days.find((candidate) => candidate.date === date);
    return day && held && getDropDay({ day, today, origin: held.origin, timeZone });
  };

  /**
   * Holds a post, or tells why it cannot be.
   *
   * @param postId Id of the post pressed.
   * @param start Point where it was pressed.
   * @returns Whether the post is held.
   */
  const lift = (postId: string, start: DragPoint): boolean => {
    const post = posts.find(({ id }) => id === postId);
    const entry = entries.find(({ id }) => id === postId);
    const origin = toZonedDateTime({ value: post?.scheduled_at, timeZone });
    const card = findPostLink(postId)?.getBoundingClientRect();
    if (!post || !entry || !origin || !card || savingIds.has(postId)) {
      return false;
    }
    if (entry.canMove !== true) {
      showToast({ group: MOVE_TOAST_GROUP, message: getDragRefusalText(post) ?? '' });
      return false;
    }
    setHeld({ post, entry, origin, card, start });
    setAim(NO_AIM);
    setHasLeftOwnDay(false);
    setIsAbandoned(false);
    return true;
  };

  /**
   * Follows the pointer: the card at once, the target when it changes.
   *
   * @param point Point under the pointer.
   */
  const follow = (point: DragPoint) => {
    if (cardRef.current && held) {
      const { start } = held;
      cardRef.current.style.transform = `translate(${String(point.x - start.x)}px, ${String(point.y - start.y)}px)`;
    }
    const next = readAim({ point, layer: layerRef.current });
    setAim((last) => (last.date === next.date && last.arrow === next.arrow ? last : next));
    if (held && next.date !== held.origin.date) {
      setHasLeftOwnDay(true);
    }
  };

  /** Lets go of the post held, whose card goes to its place in the calendar. */
  const letGo = () => {
    if (held) {
      settle({ postId: held.post.id, from: cardRef.current?.getBoundingClientRect() });
    }
    setHeld(undefined);
    setAim(NO_AIM);
  };

  /** Puts the post held back at its place, in the month where it was held. */
  const putBack = () => {
    onPutBack();
    letGo();
  };

  /** Gives the drag up. */
  const abandon = () => {
    putBack();
    setIsAbandoned(true);
  };

  /**
   * Drops the post held.
   *
   * @param point Point under the pointer.
   */
  const drop = (point: DragPoint) => {
    const { date } = readAim({ point, layer: layerRef.current });
    const dropDay = readDropDay(date);
    if (!held || !dropDay || dropDay.kind === 'own') {
      abandon();
      return;
    }
    if (dropDay.kind === 'refused') {
      putBack();
      showToast({ group: MOVE_TOAST_GROUP, message: DRAG_TOASTS[dropDay.reason] });
      return;
    }
    const { post, origin } = held;
    const check = checkMoveDate({
      date: dropDay.date,
      time: origin.time,
      timeZone,
      now: new Date(),
    });
    if (check.scheduledAt === undefined) {
      // The post has the focus before the dialog opens, which gives it back once it closes.
      flushSync(putBack);
      onTimePast({ post, aimedDate: dropDay.date });
      return;
    }
    letGo();
    onDrop({ post, scheduledAt: check.scheduledAt });
  };

  const press = usePointerDrag<string>({
    onLift: lift,
    onMove: follow,
    onDrop: drop,
    onCancel: abandon,
  });

  const dropDay = readDropDay(aim.date);

  /**
   * Writes what screen readers say of the gesture; the toast alone says its result.
   *
   * @returns The text, empty when there is nothing to say.
   */
  const announce = (): string => {
    if (!held) {
      return isAbandoned ? DRAG_TEXTS.abandoned : '';
    }
    if (!hasLeftOwnDay) {
      return describeLift({ title: held.entry.title, origin: held.origin, today });
    }
    return dropDay ? describeDropDay({ dropDay, today }) : '';
  };

  return {
    held,
    layerRef,
    cardRef,
    dropDay,
    arrow: aim.arrow,
    announcement: announce(),
    press,
    settle,
  };
}
