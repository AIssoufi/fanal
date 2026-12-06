import { describe, expect, it } from 'vitest';

import type { CalendarEntry } from '../types';
import {
  countOffHours,
  getNowLine,
  getOffHoursHeight,
  getOffHoursRow,
  getOffHoursStyle,
  getPlacementStyle,
  placeDayEntries,
  placeOffHoursEntries,
} from './weekLayout';
import { getWeekDays } from './week';

/** Days of the week of the CalendarWeek mockup. */
const WEEK = getWeekDays('2026-12-03');

/**
 * Builds a post of the week.
 *
 * @param id Its id.
 * @param time Its time, `HH:MM`.
 * @returns The post, scheduled on 3 December.
 */
function entry(id: string, time: string): CalendarEntry {
  return { id, date: '2026-12-03', time, title: id, status: 'scheduled', networks: [] };
}

/**
 * Sums up where the posts sit.
 *
 * @param entries Posts of a day.
 * @returns `[id, top, lane, lanes]` for each post.
 */
function placesOf(entries: CalendarEntry[]): [string, number, number, number][] {
  return placeDayEntries(entries).map(({ entry: { id }, top, lane, lanes }) => [
    id,
    top,
    lane,
    lanes,
  ]);
}

describe('placeDayEntries', () => {
  it('places each post at its time, 56 px an hour from 08:00, 2 px below its hour', () => {
    expect(placesOf([entry('noon', '12:00'), entry('half', '09:30')])).toEqual([
      ['half', 86, 0, 1],
      ['noon', 226, 0, 1],
    ]);
  });

  it('leaves out the posts out of the hours, and keeps those from 08:00 to 19:00', () => {
    expect(
      placesOf([
        entry('late', '22:15'),
        entry('early', '06:00'),
        entry('last', '19:00'),
        entry('after', '19:01'),
        entry('first', '08:00'),
        entry('before', '07:59'),
      ]),
    ).toEqual([
      ['first', 2, 0, 1],
      ['last', 618, 0, 1],
    ]);
  });

  it('puts side by side the posts less than an hour apart, and only them', () => {
    expect(
      placesOf([
        entry('a', '10:00'),
        entry('b', '10:00'),
        entry('c', '10:30'),
        entry('d', '11:00'),
        entry('e', '12:00'),
      ]),
    ).toEqual([
      ['a', 114, 0, 3],
      ['b', 114, 1, 3],
      ['c', 142, 2, 3],
      ['d', 170, 0, 3],
      ['e', 226, 0, 1],
    ]);
  });

  it('places a post with a malformed time at 08:00', () => {
    expect(placesOf([entry('odd', 'midi')])).toEqual([['odd', 2, 0, 1]]);
  });

  it('places nothing without posts', () => {
    expect(placeDayEntries([])).toEqual([]);
  });
});

describe('getOffHoursRow', () => {
  it.each([
    ['00:00', 'before'],
    ['07:59', 'before'],
    ['08:00', undefined],
    ['12:30', undefined],
    ['19:00', undefined],
    ['19:01', 'after'],
    ['23:59', 'after'],
  ] as const)('puts a post at %s in %j', (time, row) => {
    expect(getOffHoursRow(time)).toBe(row);
  });

  it.each(['', 'midi', '25:00', '7:5'])('keeps a malformed time %j in the hours', (time) => {
    expect(getOffHoursRow(time)).toBeUndefined();
  });
});

describe('placeOffHoursEntries', () => {
  /** Posts of a day, in no order, some of them in the hours. */
  const DAY = [
    entry('night', '22:15'),
    entry('dawn', '07:15'),
    entry('noon', '12:00'),
    entry('evening', '19:30'),
    entry('early', '06:30'),
  ];

  it('stacks the posts of a row, the earliest first, an hour apart', () => {
    const places = placeOffHoursEntries({ entries: DAY, row: 'before' });

    expect(places.map(({ entry: { id }, top, lane, lanes }) => [id, top, lane, lanes])).toEqual([
      ['early', 2, 0, 1],
      ['dawn', 58, 0, 1],
    ]);
    expect(
      placeOffHoursEntries({ entries: DAY, row: 'after' }).map(({ entry: { id } }) => id),
    ).toEqual(['evening', 'night']);
  });

  it('places nothing without a post in the row', () => {
    expect(placeOffHoursEntries({ entries: [entry('noon', '12:00')], row: 'after' })).toEqual([]);
    expect(placeOffHoursEntries({ entries: [], row: 'before' })).toEqual([]);
  });
});

describe('countOffHours', () => {
  it('counts the posts of each row in the day that has the most', () => {
    const entriesByDay = new Map([
      ['2026-12-01', [entry('a', '06:00'), entry('b', '07:00'), entry('c', '21:00')]],
      ['2026-12-03', [entry('d', '07:30'), entry('e', '20:00'), entry('f', '23:00')]],
      ['2026-12-05', [entry('g', '10:00')]],
    ]);

    expect(countOffHours({ days: WEEK, entriesByDay })).toEqual({ before: 2, after: 2 });
  });

  it('counts only the days shown', () => {
    const entriesByDay = new Map([['2026-12-12', [entry('a', '06:00')]]]);

    expect(countOffHours({ days: WEEK, entriesByDay })).toEqual({ before: 0, after: 0 });
  });

  it('counts nothing without days or posts', () => {
    expect(countOffHours({ days: [], entriesByDay: new Map() })).toEqual({ before: 0, after: 0 });
    expect(countOffHours({ days: WEEK, entriesByDay: new Map() })).toEqual({ before: 0, after: 0 });
  });
});

describe('getOffHoursHeight', () => {
  it.each([
    [1, 56],
    [3, 168],
  ])('gives %j posts an hour each, %j px', (count, height) => {
    expect(getOffHoursHeight(count)).toBe(height);
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])('gives %j no height', (count) => {
    expect(getOffHoursHeight(count)).toBe(0);
  });
});

describe('getOffHoursStyle', () => {
  it('gives the cells of a row its height', () => {
    expect(getOffHoursStyle(2)).toEqual({ height: '112px' });
  });

  it.each([0, -2, Number.NaN])('leaves out a row of %j posts', (count) => {
    expect(getOffHoursStyle(count)).toBeUndefined();
  });
});

describe('getPlacementStyle', () => {
  it('gives a post alone the width of its day, inside 4 px', () => {
    expect(getPlacementStyle({ top: 226, lane: 0, lanes: 1 })).toEqual({
      top: '226px',
      left: 'calc(4px + (100% - 8px) / 1 * 0)',
      width: 'calc((100% - 8px) / 1)',
    });
  });

  it('shares the width between the posts side by side', () => {
    expect(getPlacementStyle({ top: 114, lane: 1, lanes: 2 })).toEqual({
      top: '114px',
      left: 'calc(4px + (100% - 8px) / 2 * 1)',
      width: 'calc((100% - 8px) / 2)',
    });
  });
});

describe('getNowLine', () => {
  it('draws the time it is in the day of today', () => {
    expect(
      getNowLine({ now: new Date('2026-12-03T12:15:00Z'), timeZone: 'Europe/Paris', days: WEEK }),
    ).toEqual({ date: '2026-12-03', top: 294 });
  });

  it.each([
    ['2026-12-03T06:59:00Z', 'before 08:00'],
    ['2026-12-03T19:00:00Z', 'from 20:00'],
    ['2026-12-08T10:00:00Z', 'out of the week'],
  ])('draws nothing at %s, %s', (now) => {
    expect(
      getNowLine({ now: new Date(now), timeZone: 'Europe/Paris', days: WEEK }),
    ).toBeUndefined();
  });

  it('draws it from 08:00 on', () => {
    expect(
      getNowLine({ now: new Date('2026-12-03T07:00:00Z'), timeZone: 'Europe/Paris', days: WEEK }),
    ).toEqual({ date: '2026-12-03', top: 0 });
  });

  it('draws nothing for an unknown time zone', () => {
    expect(
      getNowLine({ now: new Date('2026-12-03T12:00:00Z'), timeZone: 'Mars/Olympus', days: WEEK }),
    ).toBeUndefined();
  });
});
