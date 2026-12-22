import type { ZonedDateTime } from '../../../utils/timeZones';
import {
  HOUR_DIGITS,
  HOUR_HEIGHT_PX,
  MINUTES_PER_HOUR,
  WEEK_EVENT_OFFSET_PX,
} from '../constants/calendar';
import { DRAG_TEXTS, ORIGIN_TOLERANCE_MINUTES, TIME_STEP_MINUTES } from '../constants/drag';
import { CALENDAR_TEXTS } from '../constants/texts';
import { formatMoveDay, formatMoveHour } from './moveSentences';
import {
  getOffHoursRow,
  GRID_END_MINUTES,
  GRID_START_MINUTES,
  LAST_START_MINUTES,
  type OffHoursRow,
  toMinutes,
  toTop,
} from './weekLayout';

/**
 * Parts of a minute kept in the time at the top of a card. A browser lays cards out at a fraction of
 * a pixel: without this rounding, a card moved by exactly half a step would fall on either side.
 */
const MINUTE_PARTS = 10;

/** Row of a day of the week: its hours, or a row out of them. */
export type WeekRow = OffHoursRow | 'hours';

/**
 * Writes minutes as a time.
 *
 * @param minutes Minutes since midnight.
 * @returns The time, `HH:MM`.
 */
function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  return [hours, minutes % MINUTES_PER_HOUR]
    .map((part) => String(part).padStart(HOUR_DIGITS, '0'))
    .join(':');
}

/**
 * Takes minutes to the nearest slot that the week offers, every 15 minutes from 08:00 to 19:00.
 *
 * @param minutes Minutes since midnight.
 * @returns The time of the slot, `HH:MM`.
 */
function snapMinutes(minutes: number): string {
  const snapped = Math.round(minutes / TIME_STEP_MINUTES) * TIME_STEP_MINUTES;
  return formatMinutes(Math.min(Math.max(snapped, GRID_START_MINUTES), LAST_START_MINUTES));
}

/** Parameters of {@link readSlotTime}. */
export interface ReadSlotTimeParams {
  /**
   * Distance from the top of the hours to the top of the card, in pixels; negative for a card higher
   * than the hours.
   */
  cardTop: number;
  /** Day under the card, `YYYY-MM-DD`. */
  date: string;
  /** Day and time of the post held, on the clock of the user. */
  origin: ZonedDateTime;
}

/**
 * Reads the time of a card held over the hours of a day. Less than half a step away from the point
 * where the post was lifted, on its own day, the post is at its place and keeps its own time, as
 * decided on #235; a post that comes from a row out of the hours has no such place there.
 *
 * @param params The top of the card, the day and the date of the post.
 * @returns The time of the post at its place, or the nearest time by steps of 15 minutes, from 08:00
 *   to 19:00.
 * @example readSlotTime({ cardTop: 380, date: '2026-12-04', origin }) // '14:45'
 */
export function readSlotTime({ cardTop, date, origin }: ReadSlotTimeParams): string {
  const hours = (cardTop - WEEK_EVENT_OFFSET_PX) / HOUR_HEIGHT_PX;
  const exactMinutes = GRID_START_MINUTES + hours * MINUTES_PER_HOUR;
  const minutes = Math.round(exactMinutes * MINUTE_PARTS) / MINUTE_PARTS;
  const ownMinutes = toMinutes(origin.time);
  const isFromTheseHours = date === origin.date && getOffHoursRow(origin.time) === undefined;
  const isAtOrigin =
    isFromTheseHours &&
    ownMinutes !== undefined &&
    Math.abs(minutes - ownMinutes) < ORIGIN_TOLERANCE_MINUTES;
  return isAtOrigin ? origin.time : snapMinutes(minutes);
}

/**
 * Gives the distance from the top of the hours to a time aimed at.
 *
 * @param time The time, `HH:MM`.
 * @returns The distance, in pixels, within the hours; 0 for a malformed time.
 */
export function getSlotTop(time: string): number {
  return toTop(Math.max(toMinutes(time) ?? GRID_START_MINUTES, GRID_START_MINUTES));
}

/** What a place of the week does with the post held over it. */
export type DropSlot =
  | {
      /**
       * `own` for the place the post comes from, where a drop changes nothing; `open` for a place
       * that takes the post; `refused` for one that has passed.
       */
      kind: 'own' | 'open' | 'refused';
      /** The day, `YYYY-MM-DD`. */
      date: string;
      /** The hours of the day. */
      row: 'hours';
      /** Time that the post would take, `HH:MM`: its own time at the place it comes from. */
      time: string;
    }
  | {
      /** The same, for a row out of the hours. */
      kind: 'own' | 'open' | 'refused';
      /** The day, `YYYY-MM-DD`. */
      date: string;
      /** « Avant 8 h » or « Après 19 h », which hold no exact time. */
      row: OffHoursRow;
      /** None: a drop there asks for the time. */
      time?: undefined;
    };

/** Parameters of {@link getDropSlot}. */
export interface GetDropSlotParams {
  /** Day aimed at, `YYYY-MM-DD`. */
  date: string;
  /** Row of the day aimed at. */
  row: WeekRow;
  /** Time aimed at, `HH:MM`, in the hours. */
  time?: string;
  /** Day and time of the post held, on the clock of the user. */
  origin: ZonedDateTime;
  /** Day and time it is, on the clock of the user; nothing has passed without it. */
  now?: ZonedDateTime;
}

/**
 * Tells what a place of the week does with the post held over it. The place it comes from is never
 * refused, even past: in the hours, it is the very time of the post (see {@link readSlotTime}).
 *
 * @param params The place, the date of the post and the time it is.
 * @returns Whether the place takes the post, at which time, or `undefined` for hours without a time.
 */
export function getDropSlot({
  date,
  row,
  time,
  origin,
  now,
}: GetDropSlotParams): DropSlot | undefined {
  const originRow = getOffHoursRow(origin.time) ?? 'hours';
  const isOwnRow = date === origin.date && row === originRow;
  if (row !== 'hours') {
    const isPast = isRowPast({ date, row, now });
    const otherKind = isPast ? 'refused' : 'open';
    return { kind: isOwnRow ? 'own' : otherKind, date, row };
  }
  if (time === undefined) {
    return undefined;
  }
  if (isOwnRow && time === origin.time) {
    return { kind: 'own', date, row, time };
  }
  const isPast = now !== undefined && `${date}T${time}` <= `${now.date}T${now.time}`;
  return { kind: isPast ? 'refused' : 'open', date, row, time };
}

/** Parameters of {@link isRowPast}. */
export interface IsRowPastParams {
  /** The day, `YYYY-MM-DD`. */
  date: string;
  /** Its row out of the hours. */
  row: OffHoursRow;
  /** Day and time it is, on the clock of the user; nothing has passed without it. */
  now?: ZonedDateTime;
}

/**
 * Tells whether a whole row out of the hours has passed: every row of a past day, and « Avant 8 h »
 * of today from 08:00 on. « Après 19 h » of today lasts until midnight.
 *
 * @param params The day, its row and the time it is.
 * @returns Whether no time of the row is ahead.
 */
export function isRowPast({ date, row, now }: IsRowPastParams): boolean {
  if (!now) {
    return false;
  }
  const isMorningOver = (toMinutes(now.time) ?? 0) >= GRID_START_MINUTES;
  const isOverToday = date === now.date && row === 'before' && isMorningOver;
  return date < now.date || isOverToday;
}

/** Parameters of {@link getPastHeight}. */
export interface GetPastHeightParams {
  /** The day, `YYYY-MM-DD`. */
  date: string;
  /** Day and time it is, on the clock of the user; nothing has passed without it. */
  now?: ZonedDateTime;
}

/**
 * Measures the hours of a day that have passed.
 *
 * @param params The day and the time it is.
 * @returns Their height from 08:00, in pixels; 0 for a day ahead.
 */
export function getPastHeight({ date, now }: GetPastHeightParams): number {
  if (!now || date > now.date) {
    return 0;
  }
  const minutes = date < now.date ? GRID_END_MINUTES : (toMinutes(now.time) ?? 0);
  return toTop(Math.min(Math.max(minutes, GRID_START_MINUTES), GRID_END_MINUTES));
}

/** Parameters of {@link isHourHidden}. */
export interface IsHourHiddenParams {
  /** Hour of the column, `HH:00`. */
  hour: string;
  /** Time that the chip of the post held shows there, `HH:MM`, if any. */
  markedTime?: string;
}

/**
 * Tells whether an hour of the column makes room for the chip of the time aimed at, as the week-drag
 * board does: the nearest hour, or the one before at the half.
 *
 * @param params The hour and the time of the chip.
 * @returns Whether the hour hides.
 * @example isHourHidden({ hour: '15:00', markedTime: '14:45' }) // true
 */
export function isHourHidden({ hour, markedTime = '' }: IsHourHiddenParams): boolean {
  const marked = toMinutes(markedTime);
  const start = toMinutes(hour);
  if (marked === undefined || start === undefined) {
    return false;
  }
  const halfHour = MINUTES_PER_HOUR / 2;
  return marked - start <= halfHour && start - marked < halfHour;
}

/** Name of each row out of the hours in a sentence, « après 19 h ». */
const ROW_NAMES: Readonly<Record<OffHoursRow, string>> = {
  before: CALENDAR_TEXTS.beforeHours.toLowerCase(),
  after: CALENDAR_TEXTS.afterHours.toLowerCase(),
};

/** Parameters of {@link describeDropSlot}. */
export interface DescribeDropSlotParams {
  /** The place aimed at. */
  slot: DropSlot;
  /** The day it is, `YYYY-MM-DD`. */
  today: string;
}

/**
 * Writes what screen readers say of the place aimed at.
 *
 * @param params The place and the day it is.
 * @returns « vendredi 4 décembre, 14 h 45 », « vendredi 4 décembre, après 19 h », « mercredi 2
 * décembre, heure passée » or « jeudi 3 décembre, place d’origine ».
 */
export function describeDropSlot({ slot, today }: DescribeDropSlotParams): string {
  const day = formatMoveDay({ date: slot.date, today });
  if (slot.kind === 'own') {
    return `${day}, ${DRAG_TEXTS.own}`;
  }
  if (slot.kind === 'refused') {
    return `${day}, ${DRAG_TEXTS.pastTime.toLowerCase()}`;
  }
  return `${day}, ${slot.row === 'hours' ? formatMoveHour(slot.time) : ROW_NAMES[slot.row]}`;
}
