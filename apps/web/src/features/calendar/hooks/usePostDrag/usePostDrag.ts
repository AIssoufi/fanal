import { type RefObject, useRef, useState } from 'react';

import type { PostResponse } from '../../../../api/types';
import { useToast } from '../../../../hooks/useToast/useToast';
import { toZonedDateTime, type ZonedDateTime } from '../../../../utils/timeZones';
import { DRAG_TEXTS } from '../../constants/drag';
import { MOVE_TOAST_GROUP } from '../../constants/moveTexts';
import type { ArrowDirection, CalendarEntry } from '../../types';
import { describeLift, getDragRefusalText, type PostMove } from '../../utils/drag';
import { useArrowHold } from '../useArrowHold/useArrowHold';
import { type DragPoint, type PressParams, usePointerDrag } from '../usePointerDrag/usePointerDrag';
import { type SettledPost, useSettledPost } from '../useSettledPost/useSettledPost';
import { findPostLink } from '../useSettledPost/utils';
import { type Aim, isSameAim, readAim } from './utils';

/** A post held over the calendar. */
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

/** What a place of the calendar does with the post held over it, whatever the view. */
export interface DropTarget {
  /**
   * `own` for the place the post comes from, where a drop changes nothing; `open` for a place that
   * takes the post; `refused` for one that does not.
   */
  kind: 'own' | 'open' | 'refused';
}

/** Parameters that the month and the week give their drag alike. */
export interface PostDragParams {
  /** Posts of the page, those being saved at their new date. */
  posts: readonly PostResponse[];
  /** The same posts, as the calendar draws them. */
  entries: readonly CalendarEntry[];
  /** The day it is, `YYYY-MM-DD`. */
  today: string;
  /** IANA time zone of the user. */
  timeZone: string;
  /** Ids of the posts being saved, which cannot be held again. */
  savingIds: ReadonlySet<string>;
  /** Shows the month or the week before or after. */
  onTurn: (arrow: ArrowDirection) => void;
  /** Shows again the page where the post was held, since nothing moved. */
  onPutBack: () => void;
  /** Saves the new date of a post. */
  onDrop: (move: PostMove) => void;
  /** Grid that scrolls sideways when the post is held near its left or right edge, if any. */
  sideScrollRef?: RefObject<HTMLElement | null>;
}

/** A target with the post held over it. */
export interface HeldOver<Target> {
  /** The post held. */
  held: HeldPost;
  /** The target. */
  target: Target;
}

/** Parameters of {@link usePostDrag}. */
export interface UsePostDragParams<Target extends DropTarget> extends Omit<
  PostDragParams,
  'onDrop'
> {
  /** Tells what the place under the post held does with it; `undefined` without a target. */
  getTarget: (over: { held: HeldPost; aim: Aim }) => Target | undefined;
  /** Writes what screen readers say of a target. */
  describeTarget: (target: Target) => string;
  /** Writes the toast of a drop on a target that refuses the post. */
  getRefusalText: (target: Target) => string;
  /**
   * Called for a drop on a target that takes the post, which is still held: it calls `letGo` or
   * `putBack` of the result.
   */
  onTake: (over: HeldOver<Target>) => void;
}

/** What a view of the calendar shows of a drag. */
export interface PostDragResult<Target extends DropTarget> {
  /** The post held, if any. */
  held: HeldPost | undefined;
  /** Ref of the layer of the post held. */
  layerRef: RefObject<HTMLDivElement | null>;
  /** Ref of its card, which follows the pointer. */
  cardRef: RefObject<HTMLDivElement | null>;
  /** The target aimed at, if any. */
  target: Target | undefined;
  /** The arrow of the header aimed at, if any. */
  arrow: ArrowDirection | undefined;
  /** What screen readers say of the gesture. */
  announcement: string;
  /** To call when a post, by its id, is pressed. */
  press: (press: PressParams<string>) => void;
  /** Shows a post at its place, with the focus. */
  settle: (settled: SettledPost) => void;
}

/** What {@link usePostDrag} gives the drag of a view. */
export interface UsePostDragResult<Target extends DropTarget> extends PostDragResult<Target> {
  /** Lets go of the post held, whose card goes to its place in the calendar. */
  letGo: () => void;
  /** Puts the post held back at its place, in the page where it was held. */
  putBack: () => void;
}

/** Nothing under the pointer. */
const NO_AIM: Aim = {};

/**
 * Holds a post of the calendar under a mouse or a pen, from the design package of 22 December 2026:
 * what the month and the week do alike. Its card follows the pointer, an arrow of the header turns
 * the page, and Escape, a release out of the targets or on the place of origin put it back. A post
 * that may not move is not held, and a toast says why. The view tells its targets and what a drop
 * there does.
 *
 * @param params The posts, the targets of the view and what to do with a drop.
 * @returns The post held, what it aims at, how to start and how to end.
 */
export function usePostDrag<Target extends DropTarget>({
  posts,
  entries,
  today,
  timeZone,
  savingIds,
  onTurn,
  onPutBack,
  sideScrollRef,
  getTarget,
  describeTarget,
  getRefusalText,
  onTake,
}: UsePostDragParams<Target>): UsePostDragResult<Target> {
  const { showToast } = useToast();
  const [held, setHeld] = useState<HeldPost>();
  const [aim, setAim] = useState(NO_AIM);
  const [hasLeftOrigin, setHasLeftOrigin] = useState(false);
  const [isAbandoned, setIsAbandoned] = useState(false);
  const layerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const settle = useSettledPost();
  useArrowHold({ arrow: aim.arrow, onTurn });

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
    setHasLeftOrigin(false);
    setIsAbandoned(false);
    return true;
  };

  /**
   * Finds what a post held aims at.
   *
   * @param heldPost The post held.
   * @param point Point under the pointer.
   * @returns The place under the pointer, and the time at the top of the card.
   */
  const readAimOf = (heldPost: HeldPost, point: DragPoint): Aim =>
    readAim({
      point,
      layer: layerRef.current,
      cardTop: heldPost.card.top + point.y - heldPost.start.y,
    });

  /**
   * Follows the pointer: the card at once, the target when it changes.
   *
   * @param point Point under the pointer.
   */
  const follow = (point: DragPoint) => {
    if (!held) {
      return;
    }
    if (cardRef.current) {
      const { start } = held;
      cardRef.current.style.transform = `translate(${String(point.x - start.x)}px, ${String(point.y - start.y)}px)`;
    }
    const next = readAimOf(held, point);
    setAim((last) => (isSameAim({ last, next }) ? last : next));
    if (getTarget({ held, aim: next })?.kind !== 'own') {
      setHasLeftOrigin(true);
    }
  };

  const letGo = () => {
    if (held) {
      settle({ postId: held.post.id, from: cardRef.current?.getBoundingClientRect() });
    }
    setHeld(undefined);
    setAim(NO_AIM);
  };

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
    const dropped = held && getTarget({ held, aim: readAimOf(held, point) });
    if (!held || !dropped || dropped.kind === 'own') {
      abandon();
      return;
    }
    if (dropped.kind === 'refused') {
      putBack();
      showToast({ group: MOVE_TOAST_GROUP, message: getRefusalText(dropped) });
      return;
    }
    onTake({ held, target: dropped });
  };

  const press = usePointerDrag<string>({
    onLift: lift,
    onMove: follow,
    onDrop: drop,
    onCancel: abandon,
    sideScrollRef,
  });

  const target = held && getTarget({ held, aim });

  /**
   * Writes what screen readers say of the gesture; the toast alone says its result.
   *
   * @returns The text, empty when there is nothing to say.
   */
  const announce = (): string => {
    if (!held) {
      return isAbandoned ? DRAG_TEXTS.abandoned : '';
    }
    if (!hasLeftOrigin) {
      return describeLift({ title: held.entry.title, origin: held.origin, today });
    }
    return target ? describeTarget(target) : '';
  };

  return {
    held,
    layerRef,
    cardRef,
    target,
    arrow: aim.arrow,
    announcement: announce(),
    press,
    settle,
    letGo,
    putBack,
  };
}
