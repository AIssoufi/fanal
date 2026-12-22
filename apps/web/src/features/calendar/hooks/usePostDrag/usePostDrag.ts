import { type RefObject, useLayoutEffect, useRef, useState } from 'react';

import type { PostResponse } from '../../../../api/types';
import { useToast } from '../../../../hooks/useToast/useToast';
import { toZonedDateTime, type ZonedDateTime } from '../../../../utils/timeZones';
import { DRAG_TEXTS } from '../../constants/drag';
import { MOVE_TOAST_GROUP } from '../../constants/moveTexts';
import type { ArrowDirection, CalendarEntry } from '../../types';
import { capitalizeFirst } from '../../utils/days';
import { describeLift, getDragRefusalText, type PostMove } from '../../utils/drag';
import { formatMoveMoment } from '../../utils/moveSentences';
import { useArrowHold } from '../useArrowHold/useArrowHold';
import {
  type DragPoint,
  type Lift,
  type PressParams,
  usePointerDrag,
} from '../usePointerDrag/usePointerDrag';
import { type SettledPost, useSettledPost } from '../useSettledPost/useSettledPost';
import { findPostCard } from '../useSettledPost/utils';
import { type Aim, isSameAim, placeCompactCard, placeRefusal, readAim } from './utils';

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
  /** Whether it is held as a compact card, which floats above the pointer. */
  isCompact: boolean;
}

/** What a place of the calendar does with the post held over it, whatever the view. */
export interface DropTarget {
  /**
   * `own` for the place the post comes from, where a drop changes nothing; `open` for a place that
   * takes the post; `refused` for one that does not.
   */
  kind: 'own' | 'open' | 'refused';
  /** Day of the place, `YYYY-MM-DD`. */
  date: string;
  /** Time that the post takes there, `HH:MM`; none on a refused day or a row out of the hours. */
  time?: string;
}

/** Parameters that the month, the days of a phone and the week give their drag alike. */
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
  /**
   * Shows the month or the week before or after; without it, the arrows of the header do nothing
   * under the post held.
   */
  onTurn?: (arrow: ArrowDirection) => void;
  /** Shows again the page where the post was held, since nothing moved. */
  onPutBack?: () => void;
  /** Saves the new date of a post. */
  onDrop: (move: PostMove) => void;
  /**
   * Whether a mouse or a pen holds the compact card too, as a finger always does: for the rows of a
   * day, much wider than the days they drop on.
   *
   * @default false
   */
  isAlwaysCompact?: boolean;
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
  /** Ref of the reason of a refusal by that card, which stays in the window. */
  refusalRef: RefObject<HTMLSpanElement | null>;
  /** The target aimed at, if any. */
  target: Target | undefined;
  /**
   * Date on the card held by a finger, « Samedi 5 décembre à 12 h 00 »: that aimed at, or that of the
   * post without a target; on a place that refuses the post, the day and the reason.
   */
  heldLine: string;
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

/** Turns no page. */
const turnNothing = () => undefined;

/** Parameters of {@link placeRefusalLabel}. */
interface PlaceRefusalLabelParams {
  /** The card held, if it shows. */
  card: HTMLElement | null;
  /** The reason of a refusal, if it shows. */
  label: HTMLElement | null;
}

/** Places the reason of a refusal, when it shows, by the card where it is now. */
function placeRefusalLabel({ card, label }: PlaceRefusalLabelParams): void {
  if (!card || !label) {
    return;
  }
  const { clientWidth, clientHeight } = document.documentElement;
  const { x, y } = placeRefusal({
    card: card.getBoundingClientRect(),
    label: { width: label.offsetWidth, height: label.offsetHeight },
    viewport: { width: clientWidth, height: clientHeight },
  });
  label.style.transform = `translate(${String(x)}px, ${String(y)}px)`;
}

/**
 * Holds a post of the calendar under a mouse, a pen or a finger, from the design package of
 * 22 December 2026: what every view does alike. Its card follows the pointer, an arrow of the header turns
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
  isAlwaysCompact = false,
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
  const refusalRef = useRef<HTMLSpanElement>(null);
  const settle = useSettledPost();
  const arrow = onTurn ? aim.arrow : undefined;
  useArrowHold({ arrow, onTurn: onTurn ?? turnNothing });

  /**
   * Moves the card held with the pointer: a compact one above it, another where it was taken.
   *
   * @param heldPost The post held.
   * @param point Point under the pointer.
   */
  const placeCard = ({ start, isCompact }: HeldPost, point: DragPoint) => {
    const card = cardRef.current;
    if (!card) {
      return;
    }
    const { x, y } = isCompact
      ? placeCompactCard({
          point,
          cardHeight: card.offsetHeight,
          windowWidth: document.documentElement.clientWidth,
        })
      : { x: point.x - start.x, y: point.y - start.y };
    card.style.transform = `translate(${String(x)}px, ${String(y)}px)`;
    placeRefusalLabel({ card: cardRef.current, label: refusalRef.current });
  };

  // The pointer may stay still after the lift: its card has its place before the browser paints.
  useLayoutEffect(() => {
    if (held?.isCompact) {
      placeCard(held, held.start);
    }
  }, [held]);

  /**
   * Holds a post, or tells why it cannot be.
   *
   * @param lifted The id of the post pressed, where, and by what.
   * @returns Whether the post is held.
   */
  const lift = ({ item: postId, start, isTouch }: Lift<string>): boolean => {
    const post = posts.find(({ id }) => id === postId);
    const entry = entries.find(({ id }) => id === postId);
    const origin = toZonedDateTime({ value: post?.scheduled_at, timeZone });
    const card = findPostCard(postId)?.getBoundingClientRect();
    if (!post || !entry || !origin || !card || savingIds.has(postId)) {
      return false;
    }
    if (entry.canMove !== true) {
      showToast({ group: MOVE_TOAST_GROUP, message: getDragRefusalText(post) ?? '' });
      return false;
    }
    setHeld({ post, entry, origin, card, start, isCompact: isTouch || isAlwaysCompact });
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
      origin: heldPost.origin,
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
    placeCard(held, point);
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
    onPutBack?.();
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
  const isRefused = target?.kind === 'refused';

  // The reason appears after the movement that aims at the place: it has its own before the paint.
  useLayoutEffect(() => {
    if (isRefused) {
      placeRefusalLabel({ card: cardRef.current, label: refusalRef.current });
    }
  }, [isRefused]);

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

  /**
   * Writes the date on the card held by a finger.
   *
   * @returns The date aimed at, that of the post, or why the place refuses it.
   */
  const writeHeldLine = (): string => {
    if (!held) {
      return '';
    }
    const isAimed = target !== undefined && target.kind !== 'own';
    if (!isAimed) {
      return capitalizeFirst(formatMoveMoment({ ...held.origin, today }));
    }
    const { kind, date, time } = target;
    return capitalizeFirst(
      kind === 'open' && time !== undefined
        ? formatMoveMoment({ date, time, today })
        : describeTarget(target),
    );
  };

  return {
    held,
    layerRef,
    cardRef,
    refusalRef,
    target,
    heldLine: writeHeldLine(),
    arrow,
    announcement: announce(),
    press,
    settle,
    letGo,
    putBack,
  };
}
