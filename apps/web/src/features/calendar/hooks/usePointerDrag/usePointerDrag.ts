import {
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
} from 'react';

import {
  DRAG_THRESHOLD_PX,
  LONG_PRESS_MS,
  LONG_PRESS_SLOP_PX,
  TOUCH_CLICK_WAIT_MS,
} from '../../constants/drag';
import { touchHold } from '../../styles/touchHold.css';
import {
  getEdgeScroll,
  getSideScroll,
  isDragStart,
  isFinger,
  swallowNextClick,
  vibrateOnLift,
} from './utils';

/** A point of the window, in pixels. */
export interface DragPoint {
  /** Distance from its left edge. */
  x: number;
  /** Distance from its top edge. */
  y: number;
}

/** An item about to be held. */
export interface Lift<Item> {
  /** The item pressed. */
  item: Item;
  /** Point where it was pressed. */
  start: DragPoint;
  /** Whether a finger holds it, rather than a mouse or a pen. */
  isTouch: boolean;
}

/** Parameters of {@link usePointerDrag}. */
export interface UsePointerDragParams<Item> {
  /**
   * Called once a mouse or a pen moved enough, or a finger stayed long enough. It returns whether
   * the item is held; otherwise the gesture ends there.
   */
  onLift: (lift: Lift<Item>) => boolean;
  /** Called with the point under the pointer, at each movement and when the page scrolls. */
  onMove: (point: DragPoint) => void;
  /** Called where the item is dropped. */
  onDrop: (point: DragPoint) => void;
  /** Called when Escape or the system ends the gesture. */
  onCancel: () => void;
  /** Area that scrolls sideways when the item is held near its left or right edge, if any. */
  sideScrollRef?: RefObject<HTMLElement | null>;
}

/** Parameters of the press that may become a drag. */
export interface PressParams<Item> {
  /** The press. */
  event: ReactPointerEvent;
  /** The item pressed. */
  item: Item;
}

/** Step of a gesture: pressed, held, or over while the button is still down. */
type DragPhase = 'pressed' | 'held' | 'over';

/** Does nothing: see where it is added. */
const keepTouchesCancelable = () => undefined;

/**
 * Drags an item with a mouse, a pen or a finger. With a mouse or a pen, the drag starts after 6 px of
 * movement with the primary button down, and Escape gives it up. With a finger, it starts after a
 * press of 400 ms, which vibrates where the device can; a finger that moves more than 8 px before
 * scrolls the page as usual, and a second finger, a call or a notification that takes the screen
 * gives the drag up. The click that ends a drag does nothing, while a short press that does not move
 * stays a plain click. Near the top and the bottom of the window, the page scrolls, and near the
 * sides of a wide area, that area.
 *
 * The gesture listens to the window, not to the item: the item may leave the page meanwhile, such
 * as when the calendar turns to another month. The item takes `touchHold`, which keeps the menu and
 * the selection of the browser away from a long press.
 *
 * @param params What to do at each step; the latest functions given are called.
 * @returns The function to call when an item is pressed.
 */
export function usePointerDrag<Item>(
  params: UsePointerDragParams<Item>,
): (press: PressParams<Item>) => void {
  const paramsRef = useRef(params);
  const gestureRef = useRef<AbortController>(undefined);

  // Before the browser hands over the next event: the first movement after a lift counts too.
  useLayoutEffect(() => {
    paramsRef.current = params;
  });

  useEffect(() => {
    // Safari decides at the start of a touch whether the page may stop its scroll: a listener added
    // once the item is held would come too late without this one.
    window.addEventListener('touchmove', keepTouchesCancelable, { passive: false });
    return () => {
      window.removeEventListener('touchmove', keepTouchesCancelable);
      gestureRef.current?.abort();
    };
  }, []);

  return useCallback(({ event, item }: PressParams<Item>) => {
    if (!isDragStart(event)) {
      return;
    }
    gestureRef.current?.abort();
    const gesture = new AbortController();
    gestureRef.current = gesture;
    const { pointerId, pointerType } = event;
    const isTouch = isFinger(event);
    const start: DragPoint = { x: event.clientX, y: event.clientY };
    let phase: DragPhase = 'pressed';
    let last = start;
    let frame = 0;

    /** Scrolls while the item stays near an edge; the scroll then moves the target. */
    const scrollNearEdge = () => {
      const step = getEdgeScroll({ position: last.y, length: window.innerHeight });
      if (step !== 0) {
        window.scrollBy(0, step);
      }
      const area = paramsRef.current.sideScrollRef?.current;
      if (area) {
        area.scrollLeft += getSideScroll({
          point: last,
          area: area.getBoundingClientRect(),
          windowWidth: window.innerWidth,
        });
      }
      frame = requestAnimationFrame(scrollNearEdge);
    };

    /** Lets go of an item held, and ends the scroll. */
    const release = () => {
      phase = 'over';
      cancelAnimationFrame(frame);
    };

    const cancel = () => {
      if (phase === 'held') {
        release();
        paramsRef.current.onCancel();
      }
    };

    const lift = () => {
      const isHeld = paramsRef.current.onLift({ item, start, isTouch });
      phase = isHeld ? 'held' : 'over';
      if (isHeld) {
        frame = requestAnimationFrame(scrollNearEdge);
      }
      if (isHeld && isTouch) {
        document.documentElement.classList.add(touchHold);
        vibrateOnLift();
      }
    };
    const longPressTimer = isTouch ? setTimeout(lift, LONG_PRESS_MS) : undefined;

    const handleMove = (move: PointerEvent) => {
      if (move.pointerId !== pointerId) {
        return;
      }
      const isReleasedElsewhere = move.buttons === 0;
      if (isReleasedElsewhere) {
        cancel();
        gesture.abort();
        return;
      }
      last = { x: move.clientX, y: move.clientY };
      const distance = Math.hypot(last.x - start.x, last.y - start.y);
      const isScroll = isTouch && phase === 'pressed' && distance > LONG_PRESS_SLOP_PX;
      if (isScroll) {
        gesture.abort();
        return;
      }
      if (!isTouch && phase === 'pressed' && distance >= DRAG_THRESHOLD_PX) {
        lift();
      }
      if (phase === 'held') {
        paramsRef.current.onMove(last);
      }
    };

    const handleUp = (up: PointerEvent) => {
      if (up.pointerId !== pointerId) {
        return;
      }
      const isPlainClick = phase === 'pressed';
      const isDropped = phase === 'held';
      release();
      gesture.abort();
      if (!isPlainClick) {
        swallowNextClick({ waitMs: isTouch ? TOUCH_CLICK_WAIT_MS : 0 });
      }
      if (isDropped) {
        paramsRef.current.onDrop({ x: up.clientX, y: up.clientY });
      }
    };

    const interrupt = () => {
      cancel();
      gesture.abort();
    };

    /** One more finger ends the gesture; it may be a pinch. */
    const handleOtherPress = (press: PointerEvent) => {
      if (press.pointerId !== pointerId) {
        interrupt();
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        interrupt();
      }
    };

    const handleKeyDown = (key: KeyboardEvent) => {
      if (key.key === 'Escape' && phase === 'held') {
        key.preventDefault();
        key.stopPropagation();
        cancel();
      }
    };

    const handleScroll = () => {
      if (phase === 'held') {
        paramsRef.current.onMove(last);
      }
    };

    /** Keeps the browser from dragging the link, selecting text or scrolling under a pen. */
    const preventNative = (native: Event) => {
      native.preventDefault();
    };

    /** Keeps the page still under the finger that holds the item. */
    const preventScroll = (touch: TouchEvent) => {
      if (phase === 'held') {
        touch.preventDefault();
      }
    };

    const options = { capture: true, signal: gesture.signal };
    window.addEventListener('pointermove', handleMove, options);
    window.addEventListener('pointerup', handleUp, options);
    window.addEventListener('pointercancel', interrupt, options);
    window.addEventListener('blur', interrupt, { signal: gesture.signal });
    window.addEventListener('keydown', handleKeyDown, options);
    window.addEventListener('scroll', handleScroll, options);
    window.addEventListener('dragstart', preventNative, options);
    window.addEventListener('selectstart', preventNative, options);
    if (pointerType === 'pen') {
      window.addEventListener('touchmove', preventNative, { ...options, passive: false });
    }
    if (isTouch) {
      window.addEventListener('touchmove', preventScroll, { ...options, passive: false });
      window.addEventListener('pointerdown', handleOtherPress, options);
      window.addEventListener('contextmenu', preventNative, options);
      document.addEventListener('visibilitychange', handleVisibility, { signal: gesture.signal });
    }
    gesture.signal.addEventListener('abort', () => {
      clearTimeout(longPressTimer);
      cancelAnimationFrame(frame);
      document.documentElement.classList.remove(touchHold);
    });
  }, []);
}
