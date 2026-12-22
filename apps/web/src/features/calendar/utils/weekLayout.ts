import type { CSSProperties } from 'react';

import { parseTimeField, toZonedDateTime } from '../../../utils/timeZones';
import {
  FIRST_HOUR,
  HOUR_HEIGHT_PX,
  LAST_HOUR,
  MINUTES_PER_HOUR,
  WEEK_EVENT_INSET_PX,
  WEEK_EVENT_MINUTES,
  WEEK_EVENT_OFFSET_PX,
} from '../constants/calendar';
import type { CalendarEntry, WeekDay } from '../types';

/** Minute of the day that starts the week grid, 08:00. */
export const GRID_START_MINUTES = FIRST_HOUR * MINUTES_PER_HOUR;

/** Minute of the day that ends the week grid, 20:00. */
export const GRID_END_MINUTES = LAST_HOUR * MINUTES_PER_HOUR;

/** Latest start in the hours, 19:00, so that a post stays inside the grid. */
export const LAST_START_MINUTES = GRID_END_MINUTES - WEEK_EVENT_MINUTES;

/** Rows of the week out of its hours: « Avant 8 h » above them, « Après 19 h » under them. */
export type OffHoursRow = 'before' | 'after';

/**
 * Reads a time as minutes since midnight.
 *
 * @param time The time, `HH:MM`.
 * @returns The minutes, or `undefined` for a malformed time.
 */
export function toMinutes(time: string): number | undefined {
  const clock = parseTimeField(time);
  return clock ? clock.hours * MINUTES_PER_HOUR + clock.minutes : undefined;
}

/**
 * Gives the distance from the top of the grid to a moment of the day.
 *
 * @param minutes The moment, in minutes since midnight.
 * @returns The distance, in pixels.
 */
export function toTop(minutes: number): number {
  return ((minutes - GRID_START_MINUTES) / MINUTES_PER_HOUR) * HOUR_HEIGHT_PX;
}

/** Where a post sits in its day. */
export interface WeekPlacement {
  /** Distance from the top of the day, in pixels. */
  top: number;
  /** Column of the post among those it would cover, from 0. */
  lane: number;
  /** Columns that share the width of the day, 1 for a post alone. */
  lanes: number;
}

/** A post of a day and where it sits. */
export interface PlacedEntry extends WeekPlacement {
  /** The post. */
  entry: CalendarEntry;
}

/** A post on its way into a column. */
interface LaneItem {
  /** The post. */
  entry: CalendarEntry;
  /** Its start drawn, in minutes since midnight. */
  start: number;
  /** Its column. */
  lane: number;
}

/**
 * Tells which row out of the hours a post of the week goes in, as decided on 6 December 2026: a
 * post before 08:00 in « Avant 8 h », one after 19:00 in « Après 19 h ».
 *
 * @param time Time of the post, `HH:MM`.
 * @returns The row, or `undefined` for a post in the hours, 19:00 included, or with a malformed
 *   time, which the hours show at 08:00.
 */
export function getOffHoursRow(time: string): OffHoursRow | undefined {
  const minutes = toMinutes(time);
  if (minutes === undefined) {
    return undefined;
  }
  if (minutes < GRID_START_MINUTES) {
    return 'before';
  }
  return minutes > LAST_START_MINUTES ? 'after' : undefined;
}

/**
 * Tells whether a post of the week shows in its hours, rather than in a row out of them.
 *
 * @param entry The post.
 * @returns Whether it shows in the hours.
 */
function isInHours(entry: CalendarEntry): boolean {
  return getOffHoursRow(entry.time) === undefined;
}

/**
 * Places the posts of a day in the hours of the week, as the CalendarWeek mockup does: each one
 * at its time, from 08:00 to 19:00; a post with a malformed time goes at 08:00. Posts less than an
 * hour apart would cover each other: they share the width of the day, side by side, each group as
 * wide as it needs. The posts out of the hours are left out: their rows list them.
 *
 * @param entries Posts of the day.
 * @returns Each post of the hours with its place, the earliest first.
 */
export function placeDayEntries(entries: readonly CalendarEntry[]): PlacedEntry[] {
  const items = entries
    .filter(isInHours)
    .map((entry) => ({ entry, start: toMinutes(entry.time) ?? GRID_START_MINUTES }))
    .sort((first, second) => first.start - second.start);
  const placed: PlacedEntry[] = [];
  let group: LaneItem[] = [];
  let laneEnds: number[] = [];
  let groupEnd = Number.NEGATIVE_INFINITY;

  /** Places the posts of the group, now that it is complete. */
  const closeGroup = () => {
    for (const { entry, start, lane } of group) {
      placed.push({
        entry,
        top: toTop(start) + WEEK_EVENT_OFFSET_PX,
        lane,
        lanes: laneEnds.length,
      });
    }
    group = [];
    laneEnds = [];
  };

  for (const { entry, start } of items) {
    const isAfterGroup = start >= groupEnd;
    if (isAfterGroup) {
      closeGroup();
    }
    const freeLane = laneEnds.findIndex((end) => end <= start);
    const lane = freeLane === -1 ? laneEnds.length : freeLane;
    laneEnds[lane] = start + WEEK_EVENT_MINUTES;
    groupEnd = Math.max(groupEnd, start + WEEK_EVENT_MINUTES);
    group.push({ entry, start, lane });
  }
  closeGroup();
  return placed;
}

/** Parameters of {@link placeOffHoursEntries}. */
export interface PlaceOffHoursEntriesParams {
  /** Posts of the day. */
  entries: readonly CalendarEntry[];
  /** Row out of the hours whose posts are placed. */
  row: OffHoursRow;
}

/**
 * Places the posts of a day in a row out of the hours: one under the other, the earliest first,
 * each as high as a post of the hours and with the width of the day.
 *
 * @param params The posts and the row.
 * @returns Each post of the row with its place, from the top of the row.
 * @example placeOffHoursEntries({ entries, row: 'before' }) // 06:30 at 2 px, 07:15 at 58 px
 */
export function placeOffHoursEntries({ entries, row }: PlaceOffHoursEntriesParams): PlacedEntry[] {
  return entries
    .filter((entry) => getOffHoursRow(entry.time) === row)
    .map((entry) => ({ entry, start: toMinutes(entry.time) ?? GRID_START_MINUTES }))
    .sort((first, second) => first.start - second.start)
    .map(({ entry }, index) => ({
      entry,
      top: index * HOUR_HEIGHT_PX + WEEK_EVENT_OFFSET_PX,
      lane: 0,
      lanes: 1,
    }));
}

/** Number of posts that each row out of the hours stacks, the most of a day of the week. */
export interface OffHoursCounts {
  /** « Avant 8 h ». */
  before: number;
  /** « Après 19 h ». */
  after: number;
}

/** Parameters of {@link countOffHours}. */
export interface CountOffHoursParams {
  /** Days of the week shown. */
  days: readonly WeekDay[];
  /** Posts of each day, by `YYYY-MM-DD`. */
  entriesByDay: ReadonlyMap<string, readonly CalendarEntry[]>;
}

/**
 * Counts the posts that the rows out of the hours stack: each row takes the height of the day
 * that has the most, so that the days stay aligned. A row without a post is left out.
 *
 * @param params The days and their posts.
 * @returns The number of posts of each row, 0 for a row left out.
 */
export function countOffHours({ days, entriesByDay }: CountOffHoursParams): OffHoursCounts {
  const counts: OffHoursCounts = { before: 0, after: 0 };
  for (const { date } of days) {
    const rows = (entriesByDay.get(date) ?? []).map((entry) => getOffHoursRow(entry.time));
    counts.before = Math.max(counts.before, rows.filter((row) => row === 'before').length);
    counts.after = Math.max(counts.after, rows.filter((row) => row === 'after').length);
  }
  return counts;
}

/**
 * Gives the height of a row out of the hours: an hour of the week for each post it stacks.
 *
 * @param count Posts that the row stacks.
 * @returns The height, in pixels; 0 for a row without a post or a count that is not one.
 */
export function getOffHoursHeight(count: number): number {
  const isCount = Number.isInteger(count) && count > 0;
  return isCount ? count * HOUR_HEIGHT_PX : 0;
}

/**
 * Writes the height of a row out of the hours as the style of its cells, in the days and in the
 * column of the hours.
 *
 * @param count Posts that the row stacks.
 * @returns Its `height`, or `undefined` for a row left out, without a post.
 */
export function getOffHoursStyle(count: number): CSSProperties | undefined {
  const height = getOffHoursHeight(count);
  return height > 0 ? { height: `${String(height)}px` } : undefined;
}

/**
 * Writes the place of a post as the style of its box: its top, and its share of the width of the
 * day, inside 4 px on each side.
 *
 * @param placement Where the post sits.
 * @returns Its `top`, `left` and `width`.
 */
export function getPlacementStyle({ top, lane, lanes }: WeekPlacement): CSSProperties {
  const share = `(100% - ${String(2 * WEEK_EVENT_INSET_PX)}px) / ${String(lanes)}`;
  return {
    top: `${String(top)}px`,
    left: `calc(${String(WEEK_EVENT_INSET_PX)}px + ${share} * ${String(lane)})`,
    width: `calc(${share})`,
  };
}

/** The line of the time it is, in the day of today. */
export interface NowLine {
  /** Today, `YYYY-MM-DD`. */
  date: string;
  /** Distance from the top of the day, in pixels. */
  top: number;
}

/** Parameters of {@link getNowLine}. */
export interface GetNowLineParams {
  /** Time it is. */
  now: Date;
  /** IANA time zone of the user. */
  timeZone: string;
  /** Days of the week shown. */
  days: readonly WeekDay[];
}

/**
 * Places the line of the time it is, drawn in the day of today as in the CalendarWeek mockup.
 *
 * @param params The time, the time zone and the days shown.
 * @returns The line, or `undefined` when today is not shown or the time is out of the hours.
 */
export function getNowLine({ now, timeZone, days }: GetNowLineParams): NowLine | undefined {
  const zoned = toZonedDateTime({ value: now.toISOString(), timeZone });
  if (!zoned) {
    return undefined;
  }
  const minutes = toMinutes(zoned.time);
  const isTodayShown = days.some(({ date }) => date === zoned.date);
  if (!isTodayShown || minutes === undefined) {
    return undefined;
  }
  const isInHours = minutes >= GRID_START_MINUTES && minutes < GRID_END_MINUTES;
  return isInHours ? { date: zoned.date, top: toTop(minutes) } : undefined;
}
