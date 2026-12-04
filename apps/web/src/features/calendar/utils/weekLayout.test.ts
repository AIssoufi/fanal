import { describe, expect, it } from 'vitest';

import type { CalendarEntry } from '../types';
import { getNowLine, getPlacementStyle, placeDayEntries } from './weekLayout';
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

  it('keeps the posts out of the hours inside the grid', () => {
    expect(
      placesOf([entry('late', '22:15'), entry('early', '06:00'), entry('last', '19:00')]),
    ).toEqual([
      ['early', 2, 0, 1],
      ['late', 618, 0, 2],
      ['last', 618, 1, 2],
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
