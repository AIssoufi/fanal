import {
  COMPACT_CARD_GAP_PX,
  COMPACT_CARD_MARGIN_PX,
  COMPACT_CARD_WIDTH_PX,
  REFUSAL_GAP_PX,
  REFUSAL_MARGIN_PX,
} from '../../constants/drag';
import type { ZonedDateTime } from '../../../../utils/timeZones';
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
  /** Day and time of the post held, on the clock of the user. */
  origin: ZonedDateTime;
}

/** Rows of a day of the week, as its elements name them. */
const WEEK_ROWS: readonly WeekRow[] = ['before', 'hours', 'after'];

/**
 * Finds the day or the arrow under the pointer, below the layer of the post held. What covers the
 * calendar there, such as a toast, is no target. In the hours of the week, the pointer chooses the
 * day, and the top of the card its time.
 *
 * @param params The point, the layer, the top of the card and the date of the post.
 * @returns The day and its row, the arrow, or neither.
 */
export function readAim({ point, layer, cardTop, origin }: ReadAimParams): Aim {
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
  const cardTopInHours = cardTop - target.getBoundingClientRect().top;
  return { date, row, time: readSlotTime({ cardTop: cardTopInHours, date, origin }) };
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

/** Parameters of {@link placeCompactCard}. */
export interface PlaceCompactCardParams {
  /** Point under the finger. */
  point: DragPoint;
  /** Height of the card, in pixels. */
  cardHeight: number;
  /** Width of the window, in pixels. */
  windowWidth: number;
}

/**
 * Places the card held by a finger: centered on it, 64 px above it, 8 px inside the screen. At the
 * very top of the screen, where the card would cover the finger and the day under it, it goes below.
 *
 * @param params The finger, the card and the window.
 * @returns The top left corner of the card, in the window.
 */
export function placeCompactCard({
  point,
  cardHeight,
  windowWidth,
}: PlaceCompactCardParams): DragPoint {
  const farthestLeft = windowWidth - COMPACT_CARD_WIDTH_PX - COMPACT_CARD_MARGIN_PX;
  const left = Math.min(point.x - COMPACT_CARD_WIDTH_PX / 2, farthestLeft);
  const top = Math.max(point.y - COMPACT_CARD_GAP_PX - cardHeight, COMPACT_CARD_MARGIN_PX);
  const isFingerCovered = point.y < top + cardHeight;
  return {
    x: Math.max(left, COMPACT_CARD_MARGIN_PX),
    y: isFingerCovered ? point.y + COMPACT_CARD_GAP_PX : top,
  };
}

/** Parameters of {@link placeRefusal}. */
export interface PlaceRefusalParams {
  /** The card held, in the window. */
  card: Pick<DOMRect, 'left' | 'top' | 'bottom'>;
  /** Size of the label, in pixels. */
  label: { width: number; height: number };
  /** Size of the window without its scroll bars, in pixels. */
  viewport: { width: number; height: number };
}

/**
 * Places the reason of a refusal by the card held, from the decision on #233: 4 px below it, or 4 px
 * above it when the label would end less than 8 px from the bottom of the window. It starts at the
 * left edge of the card, or just enough before it to stay 8 px away from the right edge.
 *
 * @param params The card, the label and the window.
 * @returns The top left corner of the label, from that of the card.
 */
export function placeRefusal({ card, label, viewport }: PlaceRefusalParams): DragPoint {
  const farthestLeft = viewport.width - REFUSAL_MARGIN_PX - label.width;
  const farthestBottom = viewport.height - REFUSAL_MARGIN_PX;
  const topBelow = card.bottom + REFUSAL_GAP_PX;
  const isTooLow = topBelow + label.height > farthestBottom;
  return {
    x: Math.min(0, farthestLeft - card.left),
    y: isTooLow ? -REFUSAL_GAP_PX - label.height : topBelow - card.top,
  };
}
