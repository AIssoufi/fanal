import type { ArrowDirection } from '../../types';
import type { DragPoint } from '../usePointerDrag/usePointerDrag';

/** What is under the post held. */
export interface Aim {
  /** Day of the grid, `YYYY-MM-DD`. */
  date?: string;
  /** Arrow of the header. */
  arrow?: ArrowDirection;
}

/** Parameters of {@link readAim}. */
export interface ReadAimParams {
  /** Point under the pointer. */
  point: DragPoint;
  /** Layer of the post held, over the page. */
  layer: Element | null;
}

/**
 * Finds the day or the arrow under the pointer, below the layer of the post held. What covers the
 * calendar there, such as a toast, is no target.
 *
 * @param params The point and the layer.
 * @returns The day, the arrow, or neither.
 */
export function readAim({ point, layer }: ReadAimParams): Aim {
  const element = document
    .elementsFromPoint(point.x, point.y)
    .find((candidate) => !layer?.contains(candidate));
  const target = element?.closest<HTMLElement>('[data-drop-day], [data-drop-arrow]');
  const { dropDay, dropArrow } = target?.dataset ?? {};
  if (dropArrow === 'previous' || dropArrow === 'next') {
    return { arrow: dropArrow };
  }
  return dropDay === undefined ? {} : { date: dropDay };
}
