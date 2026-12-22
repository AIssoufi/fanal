import { SCROLL_EDGE_PX, SCROLL_STEP_PX } from '../../constants/drag';
import type { DragPoint } from './usePointerDrag';

/** Main button of a mouse, or the tip of a pen. */
const PRIMARY_BUTTON = 0;

/** What a press tells of its pointer. */
type Press = Pick<PointerEvent, 'pointerType' | 'button' | 'ctrlKey'>;

/**
 * Tells whether a press may start a drag: the primary button of a mouse, or a pen. With Control, a
 * Mac opens the menu of the link instead.
 *
 * @param press The press.
 * @returns `false` for a finger or another button.
 */
export function isDragStart({ pointerType, button, ctrlKey }: Press): boolean {
  const isFinger = pointerType === 'touch';
  return !isFinger && button === PRIMARY_BUTTON && !ctrlKey;
}

/** Parameters of {@link getEdgeScroll}. */
export interface GetEdgeScrollParams {
  /** Distance of the pointer from the start of the area, its top or its left, in pixels. */
  position: number;
  /** Height or width of the area, in pixels. */
  length: number;
}

/**
 * Tells how far an area scrolls at each frame while an item is held.
 *
 * @param params The pointer and the area.
 * @returns A negative number near its start, a positive one near its end, 0 elsewhere.
 */
export function getEdgeScroll({ position, length }: GetEdgeScrollParams): number {
  if (position < SCROLL_EDGE_PX) {
    return -SCROLL_STEP_PX;
  }
  return position > length - SCROLL_EDGE_PX ? SCROLL_STEP_PX : 0;
}

/** Parameters of {@link getSideScroll}. */
export interface GetSideScrollParams {
  /** Point under the pointer, in the window. */
  point: DragPoint;
  /** Place of the area in the window. */
  area: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;
  /** Width of the window, which may cut the area, in pixels. */
  windowWidth: number;
}

/**
 * Tells how far an area wider than its place scrolls sideways at each frame while an item is held.
 *
 * @param params The pointer, the area and the window.
 * @returns A negative number near its left edge, a positive one near its right edge, 0 elsewhere
 *   and out of the area.
 */
export function getSideScroll({ point, area, windowWidth }: GetSideScrollParams): number {
  const left = Math.max(area.left, 0);
  const right = Math.min(area.right, windowWidth);
  const isInArea =
    point.x >= left && point.x <= right && point.y >= area.top && point.y <= area.bottom;
  return isInArea ? getEdgeScroll({ position: point.x - left, length: right - left }) : 0;
}

/**
 * Drops the click that the browser sends right after the release of a drag, before the page sees
 * it. A release that sends none leaves the next click alone.
 */
export function swallowNextClick(): void {
  const swallowing = new AbortController();
  window.addEventListener(
    'click',
    (click) => {
      click.preventDefault();
      click.stopPropagation();
    },
    { capture: true, once: true, signal: swallowing.signal },
  );
  setTimeout(() => {
    swallowing.abort();
  });
}
