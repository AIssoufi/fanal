import { describe, expect, it } from 'vitest';

import { formatFullDate, formatMonthName, getDashboardPeriods } from './dates';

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
