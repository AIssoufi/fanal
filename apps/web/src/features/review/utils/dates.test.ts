import { describe, expect, it } from 'vitest';

import { formatEventAt, formatPlannedDay, formatPlannedOn, formatSubmittedAt } from './dates';

/** Time of the display: Thursday 3 December 2026, 9:00 in Paris, as in the mockups. */
const NOW = Date.parse('2026-12-03T08:00:00Z');

/** Time zone of the demo. */
const PARIS = 'Europe/Paris';

describe('formatPlannedOn', () => {
  it.each([
    ['2026-12-10T08:30:00Z', 'le jeudi 10 décembre à 09 h 30'],
    ['2026-12-01T10:05:00Z', 'le mardi 1er décembre à 11 h 05'],
    ['2027-01-01T09:00:00Z', 'le vendredi 1er janvier 2027 à 10 h 00'],
    ['2026-12-03T22:59:00Z', 'le jeudi 3 décembre à 23 h 59'],
    ['2026-12-03T23:00:00Z', 'le vendredi 4 décembre à 00 h 00'],
  ])('writes %s as %j', (value, written) => {
    expect(formatPlannedOn({ value, timeZone: PARIS, now: NOW })).toBe(written);
  });

  it('follows the time zone of the user', () => {
    const value = '2026-12-10T08:30:00Z';

    expect(formatPlannedOn({ value, timeZone: 'America/New_York', now: NOW })).toBe(
      'le jeudi 10 décembre à 03 h 30',
    );
  });

  it.each([[null], [undefined], [''], ['demain'], ['2026-13-40T00:00:00Z']])(
    'writes nothing for %j',
    (value) => {
      expect(formatPlannedOn({ value, timeZone: PARIS, now: NOW })).toBeUndefined();
    },
  );

  it.each([[Number.NaN], [Number.POSITIVE_INFINITY]])('writes nothing at the time %s', (now) => {
    expect(
      formatPlannedOn({ value: '2026-12-10T08:30:00Z', timeZone: PARIS, now }),
    ).toBeUndefined();
  });

  it('writes nothing in an unknown time zone', () => {
    const value = '2026-12-10T08:30:00Z';

    expect(formatPlannedOn({ value, timeZone: 'Mars/Olympus', now: NOW })).toBeUndefined();
  });
});

describe('formatPlannedDay', () => {
  it.each([
    ['2026-12-10T08:30:00Z', '10 déc.'],
    ['2026-12-12T13:00:00Z', '12 déc.'],
    ['2026-12-01T10:05:00Z', '1er déc.'],
    ['2026-12-31T22:59:00Z', '31 déc.'],
    ['2026-12-31T23:00:00Z', '1er janv. 2027'],
    ['2025-05-20T08:00:00Z', '20 mai 2025'],
  ])('writes %s as %j', (value, written) => {
    expect(formatPlannedDay({ value, timeZone: PARIS, now: NOW })).toBe(written);
  });

  it('follows the time zone of the user', () => {
    expect(
      formatPlannedDay({ value: '2026-12-10T03:00:00Z', timeZone: 'America/New_York', now: NOW }),
    ).toBe('9 déc.');
  });

  it.each([[null], [undefined], [''], ['demain'], ['2026-13-40T00:00:00Z']])(
    'writes nothing for %j',
    (value) => {
      expect(formatPlannedDay({ value, timeZone: PARIS, now: NOW })).toBeUndefined();
    },
  );

  it('writes nothing in an unknown time zone or at a time that is not one', () => {
    const value = '2026-12-10T08:30:00Z';

    expect(formatPlannedDay({ value, timeZone: 'Mars/Olympus', now: NOW })).toBeUndefined();
    expect(formatPlannedDay({ value, timeZone: PARIS, now: Number.NaN })).toBeUndefined();
  });
});

describe('formatSubmittedAt', () => {
  it.each([
    ['2026-12-03T07:59:00Z', 'aujourd’hui à 08 h 59'],
    ['2026-12-02T23:00:00Z', 'aujourd’hui à 00 h 00'],
    ['2026-12-02T22:59:00Z', 'hier à 23 h 59'],
    ['2026-12-02T16:42:00Z', 'hier à 17 h 42'],
    ['2026-12-01T22:59:00Z', 'le mardi 1er décembre à 23 h 59'],
    ['2026-11-30T09:00:00Z', 'le lundi 30 novembre à 10 h 00'],
    ['2025-12-31T09:00:00Z', 'le mercredi 31 décembre 2025 à 10 h 00'],
  ])('writes %s as %j', (value, written) => {
    expect(formatSubmittedAt({ value, timeZone: PARIS, now: NOW })).toBe(written);
  });

  it('writes a date ahead of the display, from a clock that drifts, as any day', () => {
    const value = '2026-12-04T09:00:00Z';

    expect(formatSubmittedAt({ value, timeZone: PARIS, now: NOW })).toBe(
      'le vendredi 4 décembre à 10 h 00',
    );
  });

  it.each([[null], [''], ['hier']])('writes nothing for %j', (value) => {
    expect(formatSubmittedAt({ value, timeZone: PARIS, now: NOW })).toBeUndefined();
  });
});

describe('formatEventAt', () => {
  it.each([
    ['2026-12-03T08:00:00Z', 'à l’instant'],
    ['2026-12-03T07:59:00.001Z', 'à l’instant'],
    ['2026-12-03T08:00:59.999Z', 'à l’instant'],
    ['2026-12-03T07:59:00Z', 'aujourd’hui 08 h 59'],
    ['2026-12-03T08:01:00Z', 'aujourd’hui 09 h 01'],
    ['2026-12-02T16:42:00Z', 'hier 17 h 42'],
    ['2026-11-30T09:00:00Z', 'lundi 30 nov.'],
    ['2026-12-01T09:00:00Z', 'mardi 1er déc.'],
    ['2025-11-30T09:00:00Z', 'dimanche 30 nov. 2025'],
  ])('writes %s as %j', (value, written) => {
    expect(formatEventAt({ value, timeZone: PARIS, now: NOW })).toBe(written);
  });

  it.each([[null], [undefined], ['à l’instant']])('writes nothing for %j', (value) => {
    expect(formatEventAt({ value, timeZone: PARIS, now: NOW })).toBeUndefined();
  });
});
