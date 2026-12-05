import { describe, expect, it } from 'vitest';

import {
  formatFullDate,
  formatMonthName,
  formatWeekDay,
  getComingDaysPeriod,
  formatShortDate,
  getDashboardPeriods,
  getWeekPeriod,
} from './dates';

describe('formatFullDate', () => {
  it.each([
    ['2026-12-03', 'Jeudi 3 décembre 2026'],
    ['2026-12-01', 'Mardi 1er décembre 2026'],
    ['2027-01-10', 'Dimanche 10 janvier 2027'],
    ['2028-02-29', 'Mardi 29 février 2028'],
  ])('writes %s as %s', (day, text) => {
    expect(formatFullDate(day)).toBe(text);
  });

  it.each([[''], ['2026-02-30'], ['03/12/2026'], ['2026-12-3']])('writes nothing for %j', (day) => {
    expect(formatFullDate(day)).toBe('');
  });
});

describe('formatMonthName', () => {
  it.each([
    ['2026-12-03', 'décembre'],
    ['2026-11-01', 'novembre'],
    ['2027-08-31', 'août'],
  ])('names the month of %s %s', (day, name) => {
    expect(formatMonthName(day)).toBe(name);
  });

  it.each([[''], ['2026-13-01'], ['décembre']])('names nothing for %j', (day) => {
    expect(formatMonthName(day)).toBe('');
  });
});

describe('getDashboardPeriods', () => {
  it('gives December and November on the clock of Paris', () => {
    expect(getDashboardPeriods({ today: '2026-12-03', timeZone: 'Europe/Paris' })).toEqual({
      month: { from: '2026-11-30T23:00:00.000Z', to: '2026-12-31T23:00:00.000Z' },
      previousMonthDay: '2026-11-01',
      previousMonth: { from: '2026-10-31T23:00:00.000Z', to: '2026-11-30T23:00:00.000Z' },
    });
  });

  it('goes back to December of the year before in January', () => {
    expect(getDashboardPeriods({ today: '2027-01-01', timeZone: 'UTC' })).toEqual({
      month: { from: '2027-01-01T00:00:00.000Z', to: '2027-02-01T00:00:00.000Z' },
      previousMonthDay: '2026-12-01',
      previousMonth: { from: '2026-12-01T00:00:00.000Z', to: '2027-01-01T00:00:00.000Z' },
    });
  });

  it('follows summer time: March starts at 23:00 UTC, April at 22:00 UTC', () => {
    expect(getDashboardPeriods({ today: '2027-04-15', timeZone: 'Europe/Paris' })).toEqual({
      month: { from: '2027-03-31T22:00:00.000Z', to: '2027-04-30T22:00:00.000Z' },
      previousMonthDay: '2027-03-01',
      previousMonth: { from: '2027-02-28T23:00:00.000Z', to: '2027-03-31T22:00:00.000Z' },
    });
  });

  it.each([
    ['', 'Europe/Paris'],
    ['2026-02-30', 'Europe/Paris'],
    ['2026-12-03', 'Europe/Nowhere'],
  ])('gives none for %j in %j', (today, timeZone) => {
    expect(getDashboardPeriods({ today, timeZone })).toBeUndefined();
  });
});

describe('getWeekPeriod', () => {
  it('gives the seven days from today on the clock of Paris', () => {
    expect(getWeekPeriod({ today: '2026-12-03', timeZone: 'Europe/Paris' })).toEqual({
      from: '2026-12-02T23:00:00.000Z',
      to: '2026-12-09T23:00:00.000Z',
    });
  });

  it('crosses the end of the year and the change of time', () => {
    expect(getWeekPeriod({ today: '2026-12-29', timeZone: 'UTC' })).toEqual({
      from: '2026-12-29T00:00:00.000Z',
      to: '2027-01-05T00:00:00.000Z',
    });
    expect(getWeekPeriod({ today: '2027-03-25', timeZone: 'Europe/Paris' })).toEqual({
      from: '2027-03-24T23:00:00.000Z',
      to: '2027-03-31T22:00:00.000Z',
    });
  });

  it.each([
    ['', 'Europe/Paris'],
    ['2026-02-30', 'Europe/Paris'],
    ['2026-12-03', 'Europe/Nowhere'],
  ])('gives none for %j in %j', (today, timeZone) => {
    expect(getWeekPeriod({ today, timeZone })).toBeUndefined();
  });
});

describe('formatWeekDay', () => {
  it.each([
    ['2026-12-03', { weekday: 'jeu.', day: '3' }],
    ['2026-12-08', { weekday: 'mar.', day: '8' }],
    ['2027-01-01', { weekday: 'ven.', day: '1' }],
  ])('writes %s as %j', (day, label) => {
    expect(formatWeekDay(day)).toEqual(label);
  });

  it.each([[''], ['2026-02-30'], ['jeudi']])('writes nothing for %j', (day) => {
    expect(formatWeekDay(day)).toEqual({ weekday: '', day: '' });
  });
});

describe('getComingDaysPeriod', () => {
  it('gives the three weeks from today that the tip looks at', () => {
    expect(
      getComingDaysPeriod({ today: '2026-12-03', days: 21, timeZone: 'Europe/Paris' }),
    ).toEqual({
      from: '2026-12-02T23:00:00.000Z',
      to: '2026-12-23T23:00:00.000Z',
    });
  });

  it.each([
    ['', 'Europe/Paris'],
    ['2026-12-03', 'Europe/Nowhere'],
  ])('gives none for %j in %j', (today, timeZone) => {
    expect(getComingDaysPeriod({ today, days: 21, timeZone })).toBeUndefined();
  });
});

describe('formatShortDate', () => {
  it.each([
    ['2026-12-03', 'Jeudi 3 décembre'],
    ['2027-01-01', 'Vendredi 1er janvier'],
  ])('writes %s as %s', (day, text) => {
    expect(formatShortDate(day)).toBe(text);
  });

  it.each([[''], ['2026-02-30'], ['jeudi']])('writes nothing for %j', (day) => {
    expect(formatShortDate(day)).toBe('');
  });
});
