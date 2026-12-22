import {
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
} from 'react';

import { DRAG_THRESHOLD_PX } from '../../constants/drag';
import { getEdgeScroll, getSideScroll, isDragStart, swallowNextClick } from './utils';

/** A point of the window, in pixels. */
export interface DragPoint {
  /** Distance from its left edge. */
  x: number;
  /** Distance from its top edge. */
  y: number;
}

/** Parameters of {@link usePointerDrag}. */
export interface UsePointerDragParams<Item> {
  /**
   * Called once the pointer moved enough, with the item pressed and the point where it was pressed.
   * It returns whether the item is held; otherwise the gesture ends there.
   */
  onLift: (item: Item, start: DragPoint) => boolean;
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

/**
 * Drags an item with a mouse or a pen: the drag starts after 6 px of movement with the primary
 * button down, and Escape gives it up. The click that ends a drag does nothing, while a press that
 * does not move stays a plain click. Near the top and the bottom of the window, the page scrolls, and
 * near the sides of a wide area, that area.
 *
 * The gesture listens to the window, not to the item: the item may leave the page meanwhile, such
 * as when the calendar turns to another month. A finger never starts a drag here.
 *
 * @param params What to do at each step; the latest functions given are called.
 * @returns The function to call when an item is pressed.
 */
export function usePointerDrag<Item>(
  params: UsePointerDragParams<Item>,
): (press: PressParams<Item>) => void {
  const paramsRef = useRef(params);
  const gestureRef = useRef<AbortController>(undefined);

  useEffect(() => {
    paramsRef.current = params;
  });

  useEffect(
    () => () => {
      gestureRef.current?.abort();
    },
    [],
  );

  return useCallback(({ event, item }: PressParams<Item>) => {
    if (!isDragStart(event)) {
      return;
    }
    gestureRef.current?.abort();
    const gesture = new AbortController();
    gestureRef.current = gesture;
    const { pointerId, pointerType } = event;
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
      const isHeld = paramsRef.current.onLift(item, start);
      phase = isHeld ? 'held' : 'over';
      if (isHeld) {
        frame = requestAnimationFrame(scrollNearEdge);
      }
    };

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
      if (phase === 'pressed' && distance >= DRAG_THRESHOLD_PX) {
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
        swallowNextClick();
      }
      if (isDropped) {
        paramsRef.current.onDrop({ x: up.clientX, y: up.clientY });
      }
    };

    const interrupt = () => {
      cancel();
      gesture.abort();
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
    gesture.signal.addEventListener('abort', () => {
      cancelAnimationFrame(frame);
    });
  }, []);
}
