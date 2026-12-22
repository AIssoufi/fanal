import { describe, expect, it } from 'vitest';

import {
  formatTimeZoneLabel,
  formatUtcOffset,
  fromZonedDateTime,
  getUtcOffsetMinutes,
  parseDateField,
  parseTimeField,
  toUsableTimeZone,
  toZonedDateTime,
} from './timeZones';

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

describe('formatTimeZoneLabel', () => {
  it('writes the time zone with its offset, as the mockups do', () => {
    expect(formatTimeZoneLabel({ timeZone: 'Europe/Paris', date: WINTER_DAY })).toBe(
      'Europe/Paris (UTC+1)',
    );
    expect(formatTimeZoneLabel({ timeZone: 'Europe/Paris', date: SUMMER_DAY })).toBe(
      'Europe/Paris (UTC+2)',
    );
  });

  it('writes the name alone when the offset is unknown', () => {
    expect(formatTimeZoneLabel({ timeZone: 'Europe/Lumen', date: WINTER_DAY })).toBe(
      'Europe/Lumen',
    );
    expect(formatTimeZoneLabel({ timeZone: 'Europe/Paris', date: INVALID_DATE })).toBe(
      'Europe/Paris',
    );
  });
});

describe('getUtcOffsetMinutes', () => {
  it('counts the offset in minutes, ahead of or behind UTC', () => {
    expect(getUtcOffsetMinutes({ timeZone: 'Europe/Paris', date: WINTER_DAY })).toBe(60);
    expect(getUtcOffsetMinutes({ timeZone: 'Europe/Paris', date: SUMMER_DAY })).toBe(120);
    expect(getUtcOffsetMinutes({ timeZone: 'America/Montreal', date: WINTER_DAY })).toBe(-300);
    expect(getUtcOffsetMinutes({ timeZone: 'Asia/Kathmandu', date: WINTER_DAY })).toBe(345);
    expect(getUtcOffsetMinutes({ timeZone: 'UTC', date: WINTER_DAY })).toBe(0);
  });

  it('counts nothing for an unknown time zone or an Invalid Date', () => {
    expect(getUtcOffsetMinutes({ timeZone: 'Europe/Lumen', date: WINTER_DAY })).toBeUndefined();
    expect(getUtcOffsetMinutes({ timeZone: 'Europe/Paris', date: INVALID_DATE })).toBeUndefined();
  });
});

describe('toZonedDateTime', () => {
  it('gives the day and the time on the clock of the time zone', () => {
    expect(toZonedDateTime({ value: '2026-12-10T08:30:00Z', timeZone: 'Europe/Paris' })).toEqual({
      date: '2026-12-10',
      time: '09:30',
    });
    expect(toZonedDateTime({ value: '2026-07-10T08:30:00Z', timeZone: 'Europe/Paris' })).toEqual({
      date: '2026-07-10',
      time: '10:30',
    });
  });

  it('changes the day when the time zone crosses midnight', () => {
    expect(toZonedDateTime({ value: '2026-12-10T23:30:00Z', timeZone: 'Europe/Paris' })).toEqual({
      date: '2026-12-11',
      time: '00:30',
    });
    expect(
      toZonedDateTime({ value: '2026-12-10T02:00:00Z', timeZone: 'America/Montreal' }),
    ).toEqual({ date: '2026-12-09', time: '21:00' });
  });

  it.each([null, undefined, '', 'pas une date'])('gives nothing for %s', (value) => {
    expect(toZonedDateTime({ value, timeZone: 'Europe/Paris' })).toBeUndefined();
  });

  it('gives nothing for an unknown time zone', () => {
    expect(
      toZonedDateTime({ value: '2026-12-10T08:30:00Z', timeZone: 'Europe/Lumen' }),
    ).toBeUndefined();
  });
});

describe('fromZonedDateTime', () => {
  it('gives the moment of a day and a time of the time zone', () => {
    expect(
      fromZonedDateTime({ date: '2026-12-10', time: '09:30', timeZone: 'Europe/Paris' }),
    ).toEqual(new Date('2026-12-10T08:30:00Z'));
    expect(
      fromZonedDateTime({ date: '2026-07-10', time: '09:30', timeZone: 'Europe/Paris' }),
    ).toEqual(new Date('2026-07-10T07:30:00Z'));
    expect(
      fromZonedDateTime({ date: '2026-12-10', time: '21:00', timeZone: 'America/Montreal' }),
    ).toEqual(new Date('2026-12-11T02:00:00Z'));
  });

  it('reads the seconds that some browsers add to the time', () => {
    expect(
      fromZonedDateTime({ date: '2026-12-10', time: '09:30:00', timeZone: 'Europe/Paris' }),
    ).toEqual(new Date('2026-12-10T08:30:00Z'));
  });

  it('keeps the edges of the day', () => {
    expect(
      fromZonedDateTime({ date: '2026-12-31', time: '23:59', timeZone: 'Europe/Paris' }),
    ).toEqual(new Date('2026-12-31T22:59:00Z'));
    expect(
      fromZonedDateTime({ date: '2027-01-01', time: '00:00', timeZone: 'Europe/Paris' }),
    ).toEqual(new Date('2026-12-31T23:00:00Z'));
  });

  it('moves a time that summer time skips forward by the hour skipped', () => {
    expect(
      fromZonedDateTime({ date: '2027-03-28', time: '02:30', timeZone: 'Europe/Paris' }),
    ).toEqual(new Date('2027-03-28T01:30:00Z'));
  });

  it.each([
    ['Europe/Paris', '2026-10-25', '02:30', '2026-10-25T00:30:00Z'],
    ['America/Montreal', '2026-11-01', '01:30', '2026-11-01T05:30:00Z'],
  ])('takes the first of a time shown twice in %s', (timeZone, date, time, expected) => {
    expect(fromZonedDateTime({ date, time, timeZone })).toEqual(new Date(expected));
  });

  it.each([
    ['2026-10-25', '01:30', '2026-10-24T23:30:00Z'],
    ['2026-10-25', '03:00', '2026-10-25T02:00:00Z'],
    ['2027-03-28', '01:59', '2027-03-28T00:59:00Z'],
    ['2027-03-28', '03:00', '2027-03-28T01:00:00Z'],
  ])('keeps the times around a change of time, %s %s', (date, time, expected) => {
    expect(fromZonedDateTime({ date, time, timeZone: 'Europe/Paris' })).toEqual(new Date(expected));
  });

  it('round-trips with toZonedDateTime', () => {
    const moment = fromZonedDateTime({
      date: '2026-10-25',
      time: '18:45',
      timeZone: 'Europe/Paris',
    });
    expect(toZonedDateTime({ value: moment?.toISOString(), timeZone: 'Europe/Paris' })).toEqual({
      date: '2026-10-25',
      time: '18:45',
    });
  });

  it.each([
    ['an empty day', '', '09:30'],
    ['an empty time', '2026-12-10', ''],
    ['a malformed day', '10/12/2026', '09:30'],
    ['a malformed time', '2026-12-10', '9h30'],
    ['31 April', '2027-04-31', '09:30'],
    ['29 February of a common year', '2027-02-29', '09:30'],
    ['a 13th month', '2026-13-01', '09:30'],
    ['24:00', '2026-12-10', '24:00'],
    ['minute 60', '2026-12-10', '09:60'],
  ])('gives nothing for %s', (_label, date, time) => {
    expect(fromZonedDateTime({ date, time, timeZone: 'Europe/Paris' })).toBeUndefined();
  });

  it('keeps 29 February of a leap year', () => {
    expect(
      fromZonedDateTime({ date: '2028-02-29', time: '12:00', timeZone: 'Europe/Paris' }),
    ).toEqual(new Date('2028-02-29T11:00:00Z'));
  });

  it('gives nothing for an unknown time zone', () => {
    expect(
      fromZonedDateTime({ date: '2026-12-10', time: '09:30', timeZone: 'Europe/Lumen' }),
    ).toBeUndefined();
  });
});

describe('parseDateField', () => {
  it('reads a day at midnight UTC', () => {
    expect(parseDateField('2026-12-10')).toEqual(new Date('2026-12-10T00:00:00Z'));
    expect(parseDateField('2028-02-29')).toEqual(new Date('2028-02-29T00:00:00Z'));
  });

  it.each(['', '2026-12-1', '10/12/2026', '2027-02-29', '2026-04-31', '2026-00-10', '2026-12-00'])(
    'reads nothing in "%s"',
    (date) => {
      expect(parseDateField(date)).toBeUndefined();
    },
  );
});

describe('parseTimeField', () => {
  it('reads the hours and the minutes, seconds left out', () => {
    expect(parseTimeField('09:30')).toEqual({ hours: 9, minutes: 30 });
    expect(parseTimeField('00:00')).toEqual({ hours: 0, minutes: 0 });
    expect(parseTimeField('23:59:30')).toEqual({ hours: 23, minutes: 59 });
  });

  it.each(['', '9:30', '24:00', '12:60', '09h30', '09:30 '])('reads nothing in "%s"', (time) => {
    expect(parseTimeField(time)).toBeUndefined();
  });
});
