import type { ArrowDirection } from '../../types';
import { readSlotTime } from '../../utils/weekDrag';
import type { WeekRow } from '../../utils/weekDrag';
import type { DragPoint } from '../usePointerDrag/usePointerDrag';

/** What is under the post held. */
export interface Aim {
  /** Day of the month or of the week, `YYYY-MM-DD`. */
  date?: string;
  /** Row of the day of the week: its hours, or a row out of them; none in the month. */
  row?: WeekRow;
  /** Time at the top of the card, `HH:MM`, in the hours of the week only. */
  time?: string;
  /** Arrow of the header. */
  arrow?: ArrowDirection;
}

/** Parameters of {@link readAim}. */
export interface ReadAimParams {
  /** Point under the pointer. */
  point: DragPoint;
  /** Layer of the post held, over the page. */
  layer: Element | null;
  /** Distance of the card held from the top of the window, in pixels. */
  cardTop: number;
}

/** Rows of a day of the week, as its elements name them. */
const WEEK_ROWS: readonly WeekRow[] = ['before', 'hours', 'after'];

/**
 * Finds the day or the arrow under the pointer, below the layer of the post held. What covers the
 * calendar there, such as a toast, is no target. In the hours of the week, the pointer chooses the
 * day, and the top of the card its time.
 *
 * @param params The point, the layer and the top of the card.
 * @returns The day and its row, the arrow, or neither.
 */
export function readAim({ point, layer, cardTop }: ReadAimParams): Aim {
  const element = document
    .elementsFromPoint(point.x, point.y)
    .find((candidate) => !layer?.contains(candidate));
  const target = element?.closest<HTMLElement>('[data-drop-day], [data-drop-arrow]');
  const { dropDay: date, dropRow, dropArrow } = target?.dataset ?? {};
  if (dropArrow === 'previous' || dropArrow === 'next') {
    return { arrow: dropArrow };
  }
  if (!target || date === undefined) {
    return {};
  }
  const row = WEEK_ROWS.find((name) => name === dropRow);
  if (row !== 'hours') {
    return row === undefined ? { date } : { date, row };
  }
  return { date, row, time: readSlotTime(cardTop - target.getBoundingClientRect().top) };
}

/** Parameters of {@link isSameAim}. */
export interface IsSameAimParams {
  /** What was under the post held. */
  last: Aim;
  /** What is under it now. */
  next: Aim;
}

/**
 * Tells whether the post held still aims at the same place.
 *
 * @param params What was under it, and what is now.
 * @returns Whether the day, its row, the time and the arrow are the same.
 */
export function isSameAim({ last, next }: IsSameAimParams): boolean {
  const isSameDay = last.date === next.date && last.row === next.row;
  return isSameDay && last.time === next.time && last.arrow === next.arrow;
}
