import { describe, expect, it } from 'vitest';

import {
  formatDayLabel,
  formatMonthTitle,
  formatShortWeekday,
  getMonthGrid,
  getMonthPeriod,
  getToday,
  shiftMonth,
} from './month';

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

describe('shiftMonth', () => {
  it.each([
    ['2026-12-31', 1, '2027-01-01'],
    ['2026-12-03', -1, '2026-11-01'],
    ['2026-01-31', -1, '2025-12-01'],
    ['2026-03-31', -1, '2026-02-01'],
    ['2026-12-03', 0, '2026-12-01'],
    ['2026-12-03', 13, '2028-01-01'],
  ])('moves %s by %s month(s) to %s', (day, months, expected) => {
    expect(shiftMonth({ day, months })).toBe(expected);
  });

  it.each(['', '2026-02-30', 'décembre', '2026-13-01'])('gives nothing for %j', (day) => {
    expect(shiftMonth({ day, months: 1 })).toBeUndefined();
  });
});

describe('getMonthGrid', () => {
  it('fills December 2026 from Monday 30 November to Sunday 3 January, as the mockup', () => {
    const days = getMonthGrid('2026-12-03');

    expect(days).toHaveLength(35);
    expect(days[0]).toEqual({ date: '2026-11-30', dayNumber: 30, isInMonth: false });
    expect(days[1]).toEqual({ date: '2026-12-01', dayNumber: 1, isInMonth: true });
    expect(days[31]).toEqual({ date: '2026-12-31', dayNumber: 31, isInMonth: true });
    expect(days.at(-1)).toEqual({ date: '2027-01-03', dayNumber: 3, isInMonth: false });
    expect(days.filter(({ isInMonth }) => isInMonth)).toHaveLength(31);
  });

  it('starts on the first day when the month starts on a Monday', () => {
    const days = getMonthGrid('2027-02-15');

    expect(days).toHaveLength(28);
    expect(days[0]?.date).toBe('2027-02-01');
    expect(days.every(({ isInMonth }) => isInMonth)).toBe(true);
  });

  it('takes six weeks for a month that starts on a Sunday and lasts 31 days', () => {
    const days = getMonthGrid('2026-03-01');

    expect(days).toHaveLength(42);
    expect(days[6]).toEqual({ date: '2026-03-01', dayNumber: 1, isInMonth: true });
  });

  it('counts 29 days in February of a leap year', () => {
    expect(getMonthGrid('2028-02-10').filter(({ isInMonth }) => isInMonth)).toHaveLength(29);
  });

  it.each(['', '2026-12-32', 'demain'])('gives no day for %j', (day) => {
    expect(getMonthGrid(day)).toEqual([]);
  });
});

describe('getMonthPeriod', () => {
  it('goes from midnight to midnight on the clock of the user', () => {
    expect(getMonthPeriod({ day: '2026-12-03', timeZone: 'Europe/Paris' })).toEqual({
      from: '2026-11-30T23:00:00.000Z',
      to: '2026-12-31T23:00:00.000Z',
    });
  });

  it('follows a change of summer time inside the month', () => {
    expect(getMonthPeriod({ day: '2026-03-15', timeZone: 'Europe/Paris' })).toEqual({
      from: '2026-02-28T23:00:00.000Z',
      to: '2026-03-31T22:00:00.000Z',
    });
  });

  it('gives nothing for a malformed day or an unknown time zone', () => {
    expect(getMonthPeriod({ day: 'demain', timeZone: 'Europe/Paris' })).toBeUndefined();
    expect(getMonthPeriod({ day: '2026-12-03', timeZone: 'Mars/Olympus' })).toBeUndefined();
  });
});

describe('formatMonthTitle', () => {
  it.each([
    ['2026-12-03', 'Décembre 2026'],
    ['2027-01-01', 'Janvier 2027'],
    ['2026-08-31', 'Août 2026'],
    ['', ''],
    ['2026-02-30', ''],
  ])('writes %j as %j', (day, expected) => {
    expect(formatMonthTitle(day)).toBe(expected);
  });
});

describe('formatDayLabel', () => {
  it.each([
    ['2026-12-03', 'jeudi 3 décembre'],
    ['2026-11-30', 'lundi 30 novembre'],
    ['nope', ''],
  ])('writes %j as %j', (date, expected) => {
    expect(formatDayLabel(date)).toBe(expected);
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
