import { describe, expect, it } from 'vitest';

import {
  addDays,
  capitalizeFirst,
  formatDayAndMonth,
  formatDayLabel,
  formatDayWithPosts,
  formatShortWeekday,
  getPeriod,
  getToday,
  toDateField,
} from './days';

describe('toDateField', () => {
  it('writes a day at midnight UTC', () => {
    expect(toDateField(new Date('2026-12-03T00:00:00Z'))).toBe('2026-12-03');
  });
});

describe('getToday', () => {
  it('gives the day on the clock of the user', () => {
    const now = new Date('2026-12-03T23:30:00Z');

    expect(getToday({ now, timeZone: 'Europe/Paris' })).toBe('2026-12-04');
    expect(getToday({ now, timeZone: 'America/New_York' })).toBe('2026-12-03');
  });

  it('falls back to the day in UTC for an unknown time zone', () => {
    expect(getToday({ now: new Date('2026-12-03T23:30:00Z'), timeZone: 'Mars/Olympus' })).toBe(
      '2026-12-03',
    );
  });
});

describe('addDays', () => {
  it.each([
    ['2026-11-30', 7, '2026-12-07'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2026-03-01', -1, '2026-02-28'],
    ['2028-03-01', -1, '2028-02-29'],
    ['2026-12-03', 0, '2026-12-03'],
  ])('moves %s by %s day(s) to %s', (day, days, expected) => {
    expect(addDays({ day, days })).toBe(expected);
  });

  it.each(['', '2026-02-30', 'demain'])('gives nothing for %j', (day) => {
    expect(addDays({ day, days: 1 })).toBeUndefined();
  });
});

describe('getPeriod', () => {
  it('goes from midnight to midnight on the clock of the user', () => {
    expect(getPeriod({ start: '2026-11-30', end: '2026-12-07', timeZone: 'Europe/Paris' })).toEqual(
      { from: '2026-11-29T23:00:00.000Z', to: '2026-12-06T23:00:00.000Z' },
    );
  });

  it('follows a change of summer time inside the period', () => {
    expect(getPeriod({ start: '2026-03-23', end: '2026-03-30', timeZone: 'Europe/Paris' })).toEqual(
      { from: '2026-03-22T23:00:00.000Z', to: '2026-03-29T22:00:00.000Z' },
    );
  });

  it('gives nothing for a malformed day or an unknown time zone', () => {
    expect(
      getPeriod({ start: 'hier', end: '2026-12-07', timeZone: 'Europe/Paris' }),
    ).toBeUndefined();
    expect(getPeriod({ start: '2026-11-30', end: '', timeZone: 'Europe/Paris' })).toBeUndefined();
    expect(
      getPeriod({ start: '2026-11-30', end: '2026-12-07', timeZone: 'Mars/Olympus' }),
    ).toBeUndefined();
  });
});

describe('formatDayLabel', () => {
  it.each([
    ['2026-12-03', 'jeudi 3 décembre'],
    ['2026-11-30', 'lundi 30 novembre'],
    ['2026-12-01', 'mardi 1er décembre'],
    ['2026-12-11', 'vendredi 11 décembre'],
    ['nope', ''],
  ])('writes %j as %j', (date, expected) => {
    expect(formatDayLabel(date)).toBe(expected);
  });
});

describe('formatDayWithPosts', () => {
  it.each([
    ['2026-12-10', undefined, 'jeudi 10 décembre'],
    ['2026-12-10', 0, 'jeudi 10 décembre'],
    ['2026-12-01', 1, 'mardi 1er décembre, 1 publication'],
    ['2026-12-03', 2, 'jeudi 3 décembre, 2 publications'],
    ['2026-12-03', -1, 'jeudi 3 décembre'],
    ['2026-12-03', Number.NaN, 'jeudi 3 décembre'],
    ['nope', 2, ''],
  ])('writes %j with %j posts as %j', (date, postCount, expected) => {
    expect(formatDayWithPosts({ date, postCount })).toBe(expected);
  });
});

describe('formatDayAndMonth', () => {
  it.each([
    ['2026-11-30', '30 novembre'],
    ['2027-02-01', '1er février'],
    ['2026-12-21', '21 décembre'],
    ['', ''],
  ])('writes %j as %j', (date, expected) => {
    expect(formatDayAndMonth(date)).toBe(expected);
  });
});

describe('formatShortWeekday', () => {
  it.each([
    ['2026-12-03', 'jeu.'],
    ['2026-12-06', 'dim.'],
    ['', ''],
  ])('writes %j as %j', (date, expected) => {
    expect(formatShortWeekday(date)).toBe(expected);
  });
});

describe('capitalizeFirst', () => {
  it.each([
    ['décembre 2026', 'Décembre 2026'],
    ['éte', 'Éte'],
    ['', ''],
  ])('writes %j as %j', (text, expected) => {
    expect(capitalizeFirst(text)).toBe(expected);
  });
});
