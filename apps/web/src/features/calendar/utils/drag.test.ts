import { describe, expect, it } from 'vitest';

import type { PostResponse } from '../../../api/types';
import { MOCK_POST_SEEDS } from '../../../mocks/posts/constants';
import { toMockPost } from '../../../mocks/posts/utils';
import {
  applyMoves,
  describeDropDay,
  describeLift,
  getDayRefusal,
  getDragRefusalText,
  getDropDay,
  isDayClosed,
} from './drag';

/** Thursday 3 December 2026, the day of the boards. */
const TODAY = '2026-12-03';

/** Time zone of the workspace of the demo. */
const PARIS = 'Europe/Paris';

/**
 * Gives a day of the grid.
 *
 * @param date The day.
 * @param isInMonth Whether it belongs to the month shown.
 * @returns The day.
 */
function gridDay(date: string, isInMonth = true) {
  return { date, dayNumber: Number(date.slice(-2)), isInMonth };
}

/**
 * Gives a post at a date.
 *
 * @param id Its id.
 * @param scheduledAt Its date, in UTC.
 * @returns The post.
 */
function postAt(id: string, scheduledAt: string | null): PostResponse {
  const [seed] = MOCK_POST_SEEDS;
  if (!seed) {
    throw new Error('No post in the mocks.');
  }
  return { ...toMockPost({ seed, now: 0 }), id, scheduled_at: scheduledAt };
}

describe('getDayRefusal', () => {
  it.each([
    ['yesterday', gridDay('2026-12-02'), 'pastDay'],
    ['today', gridDay(TODAY), undefined],
    ['a day ahead', gridDay('2026-12-31'), undefined],
    ['a day of the next month', gridDay('2027-01-01', false), 'otherMonth'],
    ['a past day of the month before', gridDay('2026-11-30', false), 'pastDay'],
  ])('tells whether %s takes a post', (_name, day, refusal) => {
    expect(getDayRefusal({ day, today: TODAY })).toBe(refusal);
  });

  it('takes any day of the month without the day it is', () => {
    expect(getDayRefusal({ day: gridDay('2020-01-01') })).toBeUndefined();
  });
});

describe('getDropDay', () => {
  const origin = { date: '2026-12-10', time: '09:30' };

  it('keeps the time of the post on a day that takes it', () => {
    expect(
      getDropDay({ day: gridDay('2026-12-18'), today: TODAY, origin, timeZone: PARIS }),
    ).toEqual({ kind: 'open', date: '2026-12-18', time: '09:30' });
  });

  it('knows the day of the post, even past', () => {
    expect(
      getDropDay({ day: gridDay('2026-12-10'), today: '2026-12-20', origin, timeZone: PARIS }),
    ).toEqual({ kind: 'own', date: '2026-12-10', time: '09:30' });
  });

  it('tells why a day refuses the post', () => {
    expect(
      getDropDay({ day: gridDay('2026-12-02'), today: TODAY, origin, timeZone: PARIS }),
    ).toEqual({ kind: 'refused', date: '2026-12-02', reason: 'pastDay' });
  });

  it.each([
    ['the start of summer time', '2027-03-28', '09:30', '09:30'],
    ['the end of summer time', '2027-10-31', '09:30', '09:30'],
    ['a time that summer time skips', '2027-03-28', '02:30', '03:30'],
    ['a time shown twice', '2027-10-31', '02:30', '02:30'],
  ])('shows the time kept on %s', (_name, date, time, kept) => {
    const dropDay = getDropDay({
      day: gridDay(date),
      today: TODAY,
      origin: { date: '2027-01-10', time },
      timeZone: PARIS,
    });

    expect(dropDay).toEqual({ kind: 'open', date, time: kept });
  });
});

describe('getDragRefusalText', () => {
  it.each([
    ['published', /^Cette publication est déjà partie/u],
    ['being_sent', /^Cette publication est en cours d’envoi/u],
    ['failed', /^Cette publication est en échec\./u],
    ['admin_only', /Seul un administrateur peut changer sa date\.$/u],
    ['review_required', /^Une publication déjà validée ne se déplace pas\./u],
  ] as const)('tells why a post stays: %s', (reason, text) => {
    expect(getDragRefusalText({ move: { allowed: false, reason } })).toMatch(text);
  });

  it('says nothing to a viewer, for a post that moves or without an answer', () => {
    expect(
      getDragRefusalText({ move: { allowed: false, reason: 'role_not_allowed' } }),
    ).toBeUndefined();
    expect(getDragRefusalText({ move: { allowed: true, reason: null } })).toBeUndefined();
    expect(getDragRefusalText({})).toBeUndefined();
    expect(getDragRefusalText(undefined)).toBeUndefined();
  });
});

describe('describeLift', () => {
  const origin = { date: TODAY, time: '12:00' };

  it('names the post and its date', () => {
    expect(describeLift({ title: 'Portrait de verrier', origin, today: TODAY })).toBe(
      '«\u00a0Portrait de verrier\u00a0»\u00a0: déplacement commencé, depuis jeudi 3\u00a0décembre à 12\u00a0h\u00a000.',
    );
  });

  it('names a post without a title', () => {
    expect(describeLift({ title: '  ', origin, today: TODAY })).toMatch(
      /^Cette publication\s: déplacement commencé/u,
    );
  });
});

describe('describeDropDay', () => {
  it('says the day and the time kept', () => {
    expect(
      describeDropDay({
        dropDay: { kind: 'open', date: '2026-12-05', time: '12:00' },
        today: TODAY,
      }),
    ).toBe('samedi 5\u00a0décembre, 12\u00a0h\u00a000');
  });

  it('names the place of origin, without its time', () => {
    expect(
      describeDropDay({ dropDay: { kind: 'own', date: TODAY, time: '12:00' }, today: TODAY }),
    ).toBe('jeudi 3\u00a0décembre, place d’origine');
  });

  it.each([
    ['pastDay', 'mercredi 2\u00a0décembre, jour passé'],
    ['otherMonth', 'mercredi 2\u00a0décembre, autre mois'],
  ] as const)('says why the day refuses the post: %s', (reason, text) => {
    expect(
      describeDropDay({ dropDay: { kind: 'refused', date: '2026-12-02', reason }, today: TODAY }),
    ).toBe(text);
  });
});

describe('applyMoves', () => {
  const period = { from: '2026-11-30T23:00:00Z', to: '2026-12-31T23:00:00Z' };
  const first = postAt('first', '2026-12-05T09:00:00Z');
  const second = postAt('second', '2026-12-10T09:00:00Z');

  it('gives the same posts back without a move', () => {
    const posts = [first, second];

    expect(applyMoves({ posts, moves: [], period })).toBe(posts);
  });

  it('places a post at its new date, in order', () => {
    const moves = [{ post: first, scheduledAt: '2026-12-18T09:00:00Z' }];

    const moved = applyMoves({ posts: [first, second], moves, period });

    expect(moved.map(({ id }) => id)).toEqual(['second', 'first']);
    expect(moved[1]?.scheduled_at).toBe('2026-12-18T09:00:00Z');
    expect(first.scheduled_at).toBe('2026-12-05T09:00:00Z');
  });

  it('takes away a post that leaves the period, its end excluded', () => {
    const moves = [{ post: first, scheduledAt: period.to }];

    expect(applyMoves({ posts: [first, second], moves, period })).toEqual([second]);
  });

  it('brings in a post of another month', () => {
    const other = postAt('other', '2027-01-08T09:00:00Z');
    const moves = [{ post: other, scheduledAt: '2026-12-06T09:00:00Z' }];

    const moved = applyMoves({ posts: [first, second], moves, period });

    expect(moved.map(({ id }) => id)).toEqual(['first', 'other', 'second']);
  });

  it('brings nothing in without a period', () => {
    const moves = [{ post: first, scheduledAt: '2026-12-18T09:00:00Z' }];

    expect(applyMoves({ posts: [first], moves })).toEqual([]);
  });
});

describe('isDayClosed', () => {
  it.each([
    ['no post is held', '2026-12-02', undefined, false],
    ['a past day', '2026-12-02', '2026-12-10', true],
    ['the day of the post, even past', '2026-12-02', '2026-12-02', false],
    ['today', '2026-12-03', '2026-12-10', false],
  ])('reads %s', (_name, date, heldDate, isClosed) => {
    expect(isDayClosed({ day: gridDay(date), today: TODAY, heldDate })).toBe(isClosed);
  });

  it('closes a day of another month', () => {
    const day = gridDay('2027-01-02', false);

    expect(isDayClosed({ day, today: TODAY, heldDate: '2026-12-10' })).toBe(true);
  });
});
