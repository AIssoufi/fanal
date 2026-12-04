import { describe, expect, it } from 'vitest';

import {
  formatWeekTitle,
  getWeekDays,
  getWeekPeriod,
  getWeekStart,
  listHourLabels,
  shiftWeek,
} from './week';

describe('getWeekStart', () => {
  it.each([
    ['2026-12-03', '2026-11-30'],
    ['2026-11-30', '2026-11-30'],
    ['2026-12-06', '2026-11-30'],
    ['2027-01-01', '2026-12-28'],
  ])('starts the week of %s on Monday %s', (day, expected) => {
    expect(getWeekStart(day)).toBe(expected);
  });

  it.each(['', '2026-02-30', 'lundi'])('gives nothing for %j', (day) => {
    expect(getWeekStart(day)).toBeUndefined();
  });
});

describe('shiftWeek', () => {
  it.each([
    ['2026-12-03', 1, '2026-12-07'],
    ['2026-12-03', -1, '2026-11-23'],
    ['2026-12-31', 1, '2027-01-04'],
    ['2026-12-06', 0, '2026-11-30'],
  ])('moves %s by %s week(s) to Monday %s', (day, weeks, expected) => {
    expect(shiftWeek({ day, weeks })).toBe(expected);
  });

  it('gives nothing for a malformed day', () => {
    expect(shiftWeek({ day: 'demain', weeks: 1 })).toBeUndefined();
  });
});

describe('getWeekDays', () => {
  it('lists the week of the CalendarWeek mockup, from Monday 30 November', () => {
    expect(getWeekDays('2026-12-03')).toEqual([
      { date: '2026-11-30', dayNumber: 30 },
      { date: '2026-12-01', dayNumber: 1 },
      { date: '2026-12-02', dayNumber: 2 },
      { date: '2026-12-03', dayNumber: 3 },
      { date: '2026-12-04', dayNumber: 4 },
      { date: '2026-12-05', dayNumber: 5 },
      { date: '2026-12-06', dayNumber: 6 },
    ]);
  });

  it('gives no day for a malformed day', () => {
    expect(getWeekDays('2026-13-01')).toEqual([]);
  });
});

describe('getWeekPeriod', () => {
  it('goes from Monday midnight to the next Monday midnight on the clock of the user', () => {
    expect(getWeekPeriod({ day: '2026-12-03', timeZone: 'Europe/Paris' })).toEqual({
      from: '2026-11-29T23:00:00.000Z',
      to: '2026-12-06T23:00:00.000Z',
    });
  });

  it('gives nothing for a malformed day or an unknown time zone', () => {
    expect(getWeekPeriod({ day: '', timeZone: 'Europe/Paris' })).toBeUndefined();
    expect(getWeekPeriod({ day: '2026-12-03', timeZone: 'Mars/Olympus' })).toBeUndefined();
  });
});

describe('formatWeekTitle', () => {
  it.each([
    ['2026-12-03', 'Semaine du 30 novembre'],
    ['2027-02-03', 'Semaine du 1er février'],
    ['nope', ''],
  ])('titles the week of %j %j', (day, expected) => {
    expect(formatWeekTitle(day)).toBe(expected);
  });
});

describe('listHourLabels', () => {
  it('lists the hours from 08:00 to 19:00', () => {
    const hours = listHourLabels();

    expect(hours).toHaveLength(12);
    expect(hours[0]).toBe('08:00');
    expect(hours[1]).toBe('09:00');
    expect(hours.at(-1)).toBe('19:00');
  });
});
