import { SCROLL_EDGE_PX, SCROLL_STEP_PX } from '../../constants/drag';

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
  /** Distance of the pointer from the top of the window, in pixels. */
  y: number;
  /** Height of the window, in pixels. */
  height: number;
}

/**
 * Tells how far the page scrolls at each frame while an item is held.
 *
 * @param params The pointer and the window.
 * @returns A negative number near the top, a positive one near the bottom, 0 elsewhere.
 */
export function getEdgeScroll({ y, height }: GetEdgeScrollParams): number {
  if (y < SCROLL_EDGE_PX) {
    return -SCROLL_STEP_PX;
  }
  return y > height - SCROLL_EDGE_PX ? SCROLL_STEP_PX : 0;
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
