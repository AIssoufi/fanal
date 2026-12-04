import { describe, expect, it } from 'vitest';

import { formatChangedAgo, formatPlannedDate } from './dates';

/** Time of the display: Thursday 3 December 2026, 09:00 in Paris. */
const NOW = new Date('2026-12-03T08:00:00Z');

/**
 * Gives a date some milliseconds before the display, as the API writes it.
 *
 * @param ms Milliseconds before {@link NOW}.
 * @returns The date in ISO 8601.
 */
function ago(ms: number): string {
  return new Date(NOW.getTime() - ms).toISOString();
}

/**
 * Puts plain spaces in place of the no-break spaces that `Intl` writes between a number and its
 * unit ("2 h"), which look the same.
 *
 * @param text Text written by a helper, possibly missing.
 * @returns The text with plain spaces.
 */
function withPlainSpaces(text: string | undefined): string | undefined {
  return text?.replace(/\s/gu, ' ');
}

/** Milliseconds in a minute, an hour and a day, for the tests. */
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe('formatPlannedDate', () => {
  it.each([
    ['2026-12-08T08:00:00Z', 'Europe/Paris', 'Mardi 8 décembre, 09 h 00'],
    ['2026-12-17T16:30:00Z', 'Europe/Paris', 'Jeudi 17 décembre, 17 h 30'],
    ['2026-12-31T15:00:00Z', 'Europe/Paris', 'Jeudi 31 décembre, 16 h 00'],
    ['2026-12-01T08:00:00Z', 'Europe/Paris', 'Mardi 1er décembre, 09 h 00'],
    ['2026-12-08T08:00:00Z', 'Indian/Comoro', 'Mardi 8 décembre, 11 h 00'],
    ['2026-12-31T23:30:00Z', 'Europe/Paris', 'Vendredi 1er janvier 2027, 00 h 30'],
    ['2025-06-15T10:05:00Z', 'Europe/Paris', 'Dimanche 15 juin 2025, 12 h 05'],
  ])('writes %s in %s as %j', (value, timeZone, written) => {
    expect(formatPlannedDate({ value, timeZone, now: NOW })).toBe(written);
  });

  it.each([null, undefined, '', 'demain', '2026-13-45T00:00:00Z'])(
    'writes nothing for %j',
    (value) => {
      expect(formatPlannedDate({ value, timeZone: 'Europe/Paris', now: NOW })).toBeUndefined();
    },
  );
});

describe('formatChangedAgo', () => {
  it.each([
    [0, 'maintenant'],
    [MINUTE - 1, 'maintenant'],
    [MINUTE, 'il y a 1 min'],
    [59 * MINUTE, 'il y a 59 min'],
    [HOUR, 'il y a 1 h'],
    [2 * HOUR, 'il y a 2 h'],
    [DAY - 1, 'il y a 23 h'],
    [DAY, 'hier'],
    [2 * DAY - 1, 'hier'],
    [3 * DAY, 'il y a 3 jours'],
    [29 * DAY, 'il y a 29 jours'],
    [30 * DAY, 'le mois dernier'],
    [90 * DAY, 'il y a 3 mois'],
    [360 * DAY, 'l’année dernière'],
    [800 * DAY, 'il y a 2 ans'],
  ])('writes a change %i ms ago as %j', (ms, written) => {
    expect(withPlainSpaces(formatChangedAgo({ value: ago(ms), now: NOW }))).toBe(written);
  });

  it('counts a change ahead of the display as now', () => {
    expect(formatChangedAgo({ value: ago(-5 * MINUTE), now: NOW })).toBe('maintenant');
  });

  it.each([null, undefined, '', 'hier'])('writes nothing for %j', (value) => {
    expect(formatChangedAgo({ value, now: NOW })).toBeUndefined();
  });
});
