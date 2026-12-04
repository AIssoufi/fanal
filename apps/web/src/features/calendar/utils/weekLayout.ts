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
const GRID_START_MINUTES = FIRST_HOUR * MINUTES_PER_HOUR;

/** Minute of the day that ends the week grid, 20:00. */
const GRID_END_MINUTES = LAST_HOUR * MINUTES_PER_HOUR;

/** Latest start drawn, 19:00, so that a post stays inside the grid. */
const LAST_START_MINUTES = GRID_END_MINUTES - WEEK_EVENT_MINUTES;

/**
 * Reads a time as minutes since midnight.
 *
 * @param time The time, `HH:MM`.
 * @returns The minutes, or `undefined` for a malformed time.
 */
function toMinutes(time: string): number | undefined {
  const clock = parseTimeField(time);
  return clock ? clock.hours * MINUTES_PER_HOUR + clock.minutes : undefined;
}

/**
 * Gives the distance from the top of the grid to a moment of the day.
 *
 * @param minutes The moment, in minutes since midnight.
 * @returns The distance, in pixels.
 */
function toTop(minutes: number): number {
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
 * Places the posts of a day in the hours of the week, as the CalendarWeek mockup does: each one
 * at its time, a post before 08:00 at 08:00 and one after 19:00 at 19:00. Posts less than an hour
 * apart would cover each other: they share the width of the day, side by side, each group as wide
 * as it needs.
 *
 * @param entries Posts of the day.
 * @returns Each post with its place, the earliest first.
 */
export function placeDayEntries(entries: readonly CalendarEntry[]): PlacedEntry[] {
  const items = entries
    .map((entry) => {
      const minutes = toMinutes(entry.time) ?? GRID_START_MINUTES;
      return { entry, start: Math.min(Math.max(minutes, GRID_START_MINUTES), LAST_START_MINUTES) };
    })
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
