import { describe, expect, it } from 'vitest';

import { WEEK_EVENT_OFFSET_PX } from '../constants/calendar';
import {
  describeDropSlot,
  type DropSlot,
  getDropSlot,
  type GetDropSlotParams,
  getPastHeight,
  getSlotTop,
  isHourHidden,
  isRowPast,
  readSlotTime,
} from './weekDrag';

/** Thursday 3 December 2026 at 10:20, the time of the boards. */
const NOW = { date: '2026-12-03', time: '10:20' };

/** « Soufflage en direct », on that day at 18:00. */
const ORIGIN = { date: '2026-12-03', time: '18:00' };

/**
 * Aims at the hours of Friday 4 December at 14:45, unless told otherwise.
 *
 * @param params What differs.
 * @returns What the place does.
 */
function aimAt(params: Partial<GetDropSlotParams>): DropSlot | undefined {
  return getDropSlot({
    date: '2026-12-04',
    row: 'hours',
    time: '14:45',
    origin: ORIGIN,
    now: NOW,
    ...params,
  });
}

/**
 * Finds where the card of a post is in its day.
 *
 * @param time Time of the post, `HH:MM`.
 * @returns The distance from the top of the hours to the top of the card, in pixels.
 */
function getCardTop(time: string): number {
  return getSlotTop(time) + WEEK_EVENT_OFFSET_PX;
}

describe('readSlotTime', () => {
  it.each([
    [2, '08:00'],
    [8, '08:00'],
    [9, '08:15'],
    [16, '08:15'],
    [380, '14:45'],
    [618, '19:00'],
  ])('reads a card at %i px as %s', (cardTop, time) => {
    expect(readSlotTime({ cardTop, date: '2026-12-04', origin: ORIGIN })).toBe(time);
  });

  it('keeps the time from 08:00 to 19:00 for a card out of the hours', () => {
    expect(readSlotTime({ cardTop: -300, date: '2026-12-04', origin: ORIGIN })).toBe('08:00');
    expect(readSlotTime({ cardTop: 5000, date: '2026-12-04', origin: ORIGIN })).toBe('19:00');
  });

  it.each([
    ['09:20', 0, '09:20'],
    ['09:20', -6, '09:20'],
    ['09:20', 6, '09:20'],
    ['09:20', -7, '09:15'],
    ['09:20', -11, '09:15'],
    ['09:20', -12, '09:00'],
    ['09:20', -26, '08:45'],
    ['09:20', 7, '09:30'],
    ['09:20', 16, '09:30'],
    ['09:20', 17, '09:45'],
    ['09:15', -6, '09:15'],
    ['09:15', 6, '09:15'],
    ['09:15', -8, '09:00'],
    ['09:15', 7, '09:30'],
    ['09:16', -7, '09:15'],
    ['09:16', 7, '09:30'],
    ['08:00', -40, '08:00'],
    ['08:05', -7, '08:00'],
    ['19:00', 40, '19:00'],
    ['18:55', 7, '19:00'],
  ])('reads a post of %s held %i px away from its place as %s', (ownTime, distance, time) => {
    const origin = { date: '2026-12-03', time: ownTime };
    expect(
      readSlotTime({ cardTop: getCardTop(ownTime) + distance, date: origin.date, origin }),
    ).toBe(time);
  });

  it.each([-1 / 64, 0, 1 / 64])('leaves the place at 7 px, laid out %f px away', (shift) => {
    const origin = { date: '2026-12-03', time: '09:20' };
    const cardTop = getCardTop(origin.time) + shift;

    expect(readSlotTime({ cardTop: cardTop + 7, date: origin.date, origin })).toBe('09:30');
    expect(readSlotTime({ cardTop: cardTop - 7, date: origin.date, origin })).toBe('09:15');
  });

  it('gives the nearest step on another day, at the very time of the post', () => {
    const origin = { date: '2026-12-03', time: '09:20' };
    const cardTop = getCardTop(origin.time);

    expect(readSlotTime({ cardTop, date: '2026-12-04', origin })).toBe('09:15');
  });

  it.each(['07:58', '19:05', 'bad'])('has no place in the hours for a post of "%s"', (time) => {
    const origin = { date: '2026-12-03', time };

    expect(readSlotTime({ cardTop: getCardTop('08:00'), date: origin.date, origin })).toBe('08:00');
    expect(readSlotTime({ cardTop: getCardTop('19:05'), date: origin.date, origin })).toBe('19:00');
  });
});

describe('getDropSlot', () => {
  it('takes a post at another day and time', () => {
    expect(aimAt({})).toEqual({ kind: 'open', date: '2026-12-04', row: 'hours', time: '14:45' });
  });

  it('takes the post at another time of its day', () => {
    expect(aimAt({ date: '2026-12-03', time: '18:15' })).toMatchObject({ kind: 'open' });
  });

  it.each([
    ['2026-12-02', '19:00', 'refused'],
    ['2026-12-03', '10:15', 'refused'],
    ['2026-12-03', '10:30', 'open'],
  ])('compares %s at %s with the time it is', (date, time, kind) => {
    expect(aimAt({ date, time })).toMatchObject({ kind });
  });

  it('refuses the very minute it is, and nothing without the time', () => {
    const now = { ...NOW, time: '10:30' };
    expect(aimAt({ date: '2026-12-03', time: '10:30', now })).toMatchObject({ kind: 'refused' });
    expect(aimAt({ date: '2020-01-01', now: undefined })).toMatchObject({ kind: 'open' });
  });

  it('never refuses the place of origin, even past', () => {
    const origin = { date: '2026-12-01', time: '09:30' };

    expect(aimAt({ ...origin, origin })).toEqual({ kind: 'own', row: 'hours', ...origin });
  });

  it('takes a post out of the quarters at every step around its own time', () => {
    const origin = { date: '2026-12-04', time: '14:40' };

    expect(aimAt({ origin, time: '14:40' })).toMatchObject({ kind: 'own', time: '14:40' });
    expect(aimAt({ origin })).toMatchObject({ kind: 'open', time: '14:45' });
    expect(aimAt({ origin, time: '14:30' })).toMatchObject({ kind: 'open', time: '14:30' });
  });

  it('takes a post on a row out of the hours without a time, unless the row has passed', () => {
    expect(aimAt({ row: 'after', time: undefined })).toEqual({
      kind: 'open',
      date: '2026-12-04',
      row: 'after',
    });
    expect(aimAt({ row: 'before', date: '2026-12-03' })).toMatchObject({ kind: 'refused' });
  });

  it('knows the row that a post comes from, and takes it in the hours of the same day', () => {
    const origin = { date: '2026-12-04', time: '21:45' };

    expect(aimAt({ origin, row: 'after' })).toMatchObject({ kind: 'own' });
    expect(aimAt({ origin, row: 'before' })).toMatchObject({ kind: 'open' });
    expect(aimAt({ origin, time: '19:00' })).toMatchObject({ kind: 'open', time: '19:00' });
  });

  it('gives nothing for the hours without a time', () => {
    expect(aimAt({ time: undefined })).toBeUndefined();
  });
});

describe('isRowPast', () => {
  it.each([
    ['2026-12-02', 'after', '10:20', true],
    ['2026-12-03', 'before', '07:59', false],
    ['2026-12-03', 'before', '08:00', true],
    ['2026-12-03', 'after', '23:59', false],
    ['2026-12-04', 'before', '23:59', false],
  ] as const)('tells whether the row of %s "%s" is over at %s', (date, row, time, isPast) => {
    expect(isRowPast({ date, row, now: { date: '2026-12-03', time } })).toBe(isPast);
  });

  it('tells nothing without the time it is', () => {
    expect(isRowPast({ date: '2020-01-01', row: 'before' })).toBe(false);
  });
});

describe('getPastHeight', () => {
  it.each([
    ['2026-12-02', '10:20', 672],
    ['2026-12-03', '07:00', 0],
    ['2026-12-03', '10:30', 140],
    ['2026-12-03', '23:00', 672],
    ['2026-12-04', '10:20', 0],
  ])('measures what has passed of %s at %s', (date, time, height) => {
    expect(getPastHeight({ date, now: { date: '2026-12-03', time } })).toBe(height);
  });

  it('measures nothing without the time it is, or with a malformed one', () => {
    expect(getPastHeight({ date: '2020-01-01' })).toBe(0);
    expect(getPastHeight({ date: '2026-12-03', now: { ...NOW, time: '' } })).toBe(0);
  });
});

describe('getSlotTop', () => {
  it('places a time in the hours, a malformed or an earlier one at their top', () => {
    expect(getSlotTop('14:45')).toBe(378);
    expect(getSlotTop('06:30')).toBe(0);
    expect(getSlotTop('')).toBe(0);
  });
});

describe('isHourHidden', () => {
  it.each([
    ['14:45', '15:00'],
    ['14:15', '14:00'],
    ['14:30', '14:00'],
    ['14:00', '14:00'],
  ])('makes room for %s in place of %s alone', (markedTime, hidden) => {
    const hours = ['13:00', '14:00', '15:00', '16:00'];

    expect(hours.filter((hour) => isHourHidden({ hour, markedTime }))).toEqual([hidden]);
  });

  it('hides nothing without a time', () => {
    expect(isHourHidden({ hour: '08:00' })).toBe(false);
    expect(isHourHidden({ hour: '', markedTime: '08:00' })).toBe(false);
  });
});

describe('describeDropSlot', () => {
  const day = { date: '2026-12-04' };

  it.each<[DropSlot, RegExp]>([
    [{ ...day, kind: 'open', row: 'hours', time: '14:45' }, /^vendredi 4\sdécembre, 14\sh\s45$/u],
    [{ ...day, kind: 'open', row: 'after' }, /^vendredi 4\sdécembre, après 19\sh$/u],
    [{ ...day, kind: 'open', row: 'before' }, /^vendredi 4\sdécembre, avant 8\sh$/u],
    [{ ...day, kind: 'refused', row: 'before' }, /^vendredi 4\sdécembre, heure passée$/u],
    [{ ...day, kind: 'own', row: 'hours', time: '18:00' }, /décembre, place d’origine$/u],
  ])('says %o', (slot, text) => {
    expect(describeDropSlot({ slot, today: NOW.date })).toMatch(text);
  });
});
