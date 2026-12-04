import { describe, expect, it } from 'vitest';

import {
  formatPasswordAge,
  formatSessionStart,
  formatUtcOffset,
  getTimeZoneOptions,
  toUsableTimeZone,
} from './dates';

/** A winter day of the mockups: Paris is at UTC+1, Montreal at UTC−5. */
const WINTER_DAY = new Date('2026-12-04T10:00:00Z');

/** A summer day: Paris is at UTC+2, Montreal at UTC−4. */
const SUMMER_DAY = new Date('2026-07-04T10:00:00Z');

/** An Invalid Date. */
const INVALID_DATE = new Date('not a date');

describe('toUsableTimeZone', () => {
  it('keeps a time zone that Intl knows', () => {
    expect(toUsableTimeZone('Indian/Comoro')).toBe('Indian/Comoro');
  });

  it.each([undefined, '', 'Europe/Lumen'])('falls back to Paris for %j', (timeZone) => {
    expect(toUsableTimeZone(timeZone)).toBe('Europe/Paris');
  });
});

describe('formatUtcOffset', () => {
  it('writes the offsets of the mockup in winter', () => {
    expect(formatUtcOffset({ timeZone: 'Europe/Paris', date: WINTER_DAY })).toBe('UTC+1');
    expect(formatUtcOffset({ timeZone: 'Indian/Comoro', date: WINTER_DAY })).toBe('UTC+3');
    expect(formatUtcOffset({ timeZone: 'America/Montreal', date: WINTER_DAY })).toBe('UTC−5');
  });

  it('follows summer time', () => {
    expect(formatUtcOffset({ timeZone: 'Europe/Paris', date: SUMMER_DAY })).toBe('UTC+2');
    expect(formatUtcOffset({ timeZone: 'America/Montreal', date: SUMMER_DAY })).toBe('UTC−4');
  });

  it('writes the minutes of an offset that is not a whole hour', () => {
    expect(formatUtcOffset({ timeZone: 'Asia/Kolkata', date: WINTER_DAY })).toBe('UTC+5:30');
    expect(formatUtcOffset({ timeZone: 'Asia/Kathmandu', date: WINTER_DAY })).toBe('UTC+5:45');
  });

  it('writes no offset as "UTC+0"', () => {
    expect(formatUtcOffset({ timeZone: 'UTC', date: WINTER_DAY })).toBe('UTC+0');
    expect(formatUtcOffset({ timeZone: 'Europe/London', date: WINTER_DAY })).toBe('UTC+0');
  });

  it('writes nothing for an unknown time zone or an Invalid Date', () => {
    expect(formatUtcOffset({ timeZone: 'Europe/Lumen', date: WINTER_DAY })).toBeUndefined();
    expect(formatUtcOffset({ timeZone: '', date: WINTER_DAY })).toBeUndefined();
    expect(formatUtcOffset({ timeZone: 'Europe/Paris', date: INVALID_DATE })).toBeUndefined();
  });
});

describe('getTimeZoneOptions', () => {
  it('offers the time zones of the mockup, with their offsets', () => {
    expect(getTimeZoneOptions({ current: 'Europe/Paris', date: WINTER_DAY })).toEqual([
      { value: 'Europe/Paris', label: 'Europe/Paris (UTC+1)' },
      { value: 'Indian/Comoro', label: 'Indian/Comoro (UTC+3)' },
      { value: 'America/Montreal', label: 'America/Montreal (UTC−5)' },
    ]);
  });

  it('adds the time zone of the profile when the mockup does not list it', () => {
    const options = getTimeZoneOptions({ current: 'Asia/Tokyo', date: WINTER_DAY });

    expect(options.map(({ value }) => value)).toEqual([
      'Europe/Paris',
      'Indian/Comoro',
      'America/Montreal',
      'Asia/Tokyo',
    ]);
    expect(options[3]?.label).toBe('Asia/Tokyo (UTC+9)');
  });

  it('shows the name alone of a time zone that the browser does not know', () => {
    const options = getTimeZoneOptions({ current: 'Europe/Lumen', date: WINTER_DAY });

    expect(options[3]).toEqual({ value: 'Europe/Lumen', label: 'Europe/Lumen' });
  });

  it('adds nothing without a time zone', () => {
    expect(getTimeZoneOptions({ date: WINTER_DAY })).toHaveLength(3);
    expect(getTimeZoneOptions({ current: '', date: WINTER_DAY })).toHaveLength(3);
  });

  it('shows the names alone on an Invalid Date', () => {
    expect(
      getTimeZoneOptions({ current: 'Europe/Paris', date: INVALID_DATE }).map(({ label }) => label),
    ).toEqual(['Europe/Paris', 'Indian/Comoro', 'America/Montreal']);
  });
});

describe('formatSessionStart', () => {
  it('writes the first of the month as an ordinal, without the year of this year', () => {
    expect(
      formatSessionStart({
        startedAt: '2026-12-01T08:15:00Z',
        timeZone: 'Europe/Paris',
        now: WINTER_DAY,
      }),
    ).toBe('1er décembre');
  });

  it('writes the other days as numbers', () => {
    expect(formatSessionStart({ startedAt: '2026-11-15T08:15:00Z', now: WINTER_DAY })).toBe(
      '15 novembre',
    );
    expect(formatSessionStart({ startedAt: '2026-11-11T08:15:00Z', now: WINTER_DAY })).toBe(
      '11 novembre',
    );
  });

  it('follows the time zone of the user', () => {
    const startedAt = '2026-11-30T23:30:00Z';

    expect(formatSessionStart({ startedAt, timeZone: 'Europe/Paris', now: WINTER_DAY })).toBe(
      '1er décembre',
    );
    expect(formatSessionStart({ startedAt, timeZone: 'America/Montreal', now: WINTER_DAY })).toBe(
      '30 novembre',
    );
  });

  it('adds the year of another year', () => {
    expect(formatSessionStart({ startedAt: '2025-12-28T08:15:00Z', now: WINTER_DAY })).toBe(
      '28 décembre 2025',
    );
  });

  it('counts the year in the time zone of the user', () => {
    const newYear = new Date('2027-01-01T00:30:00Z');

    expect(
      formatSessionStart({
        startedAt: '2026-12-31T23:15:00Z',
        timeZone: 'Europe/Paris',
        now: newYear,
      }),
    ).toBe('1er janvier');
  });

  it('falls back to Paris for an unknown time zone', () => {
    expect(
      formatSessionStart({ startedAt: '2026-11-30T23:30:00Z', timeZone: 'Lumen', now: WINTER_DAY }),
    ).toBe('1er décembre');
  });

  it('writes the year when the current date is invalid', () => {
    expect(formatSessionStart({ startedAt: '2026-12-01T08:15:00Z', now: INVALID_DATE })).toBe(
      '1er décembre 2026',
    );
  });

  it.each([null, undefined, '', 'yesterday'])('writes nothing for the start %j', (startedAt) => {
    expect(formatSessionStart({ startedAt, now: WINTER_DAY })).toBeUndefined();
  });
});

describe('formatPasswordAge', () => {
  /**
   * Gives a date some days before the winter day.
   *
   * @param days Days before.
   * @returns The date, in ISO 8601.
   */
  function daysBefore(days: number): string {
    return new Date(WINTER_DAY.getTime() - days * 86_400_000).toISOString();
  }

  it('tells the age of the demo password, as the mockup', () => {
    expect(formatPasswordAge({ changedAt: '2026-09-03T07:30:00Z', now: WINTER_DAY })).toBe(
      'il y a 3 mois',
    );
  });

  it('counts in days within the month', () => {
    expect(formatPasswordAge({ changedAt: daysBefore(0), now: WINTER_DAY })).toBe('aujourd’hui');
    expect(formatPasswordAge({ changedAt: daysBefore(0.99), now: WINTER_DAY })).toBe('aujourd’hui');
    expect(formatPasswordAge({ changedAt: daysBefore(1), now: WINTER_DAY })).toBe('hier');
    expect(formatPasswordAge({ changedAt: daysBefore(5), now: WINTER_DAY })).toBe('il y a 5 jours');
    expect(formatPasswordAge({ changedAt: daysBefore(30), now: WINTER_DAY })).toBe(
      'il y a 30 jours',
    );
  });

  it('counts in months from 31 days, and in years from 12 months', () => {
    expect(formatPasswordAge({ changedAt: daysBefore(31), now: WINTER_DAY })).toBe(
      'le mois dernier',
    );
    expect(formatPasswordAge({ changedAt: daysBefore(364), now: WINTER_DAY })).toBe(
      'il y a 11 mois',
    );
    expect(formatPasswordAge({ changedAt: daysBefore(366), now: WINTER_DAY })).toBe(
      'l’année dernière',
    );
    expect(formatPasswordAge({ changedAt: daysBefore(800), now: WINTER_DAY })).toBe('il y a 2 ans');
  });

  it('counts a date in the future as today', () => {
    expect(formatPasswordAge({ changedAt: '2026-12-05T10:00:00Z', now: WINTER_DAY })).toBe(
      'aujourd’hui',
    );
  });

  it('tells nothing without a valid date', () => {
    expect(formatPasswordAge({ changedAt: undefined, now: WINTER_DAY })).toBeUndefined();
    expect(formatPasswordAge({ changedAt: '', now: WINTER_DAY })).toBeUndefined();
    expect(formatPasswordAge({ changedAt: 'last week', now: WINTER_DAY })).toBeUndefined();
    expect(
      formatPasswordAge({ changedAt: '2026-09-03T07:30:00Z', now: INVALID_DATE }),
    ).toBeUndefined();
  });
});
