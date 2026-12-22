import { describe, expect, it } from 'vitest';

import { NO_BREAK_SPACE } from '../constants/moveTexts';
import {
  describeChosenDate,
  describeMove,
  describePlannedDate,
  describeUndoneMove,
  formatMoveDay,
  formatMoveMoment,
  getMoveLabel,
} from './moveSentences';

/** Time zone of the tests. */
const PARIS = 'Europe/Paris';

/** Thursday 3 December 2026, 9 h in Paris. */
const NOW = new Date('2026-12-03T08:00:00Z');

/** Day of {@link NOW}. */
const TODAY = '2026-12-03';

/**
 * Writes a text with the plain spaces of the texts of the design package.
 *
 * @param text The text.
 * @returns The text, without non-breaking spaces.
 */
function plain(text: string): string {
  return text.replaceAll(NO_BREAK_SPACE, ' ');
}

describe('formatMoveDay', () => {
  it('leaves the current year out and keeps the number with its month', () => {
    expect(formatMoveDay({ date: '2026-12-03', today: TODAY })).toBe(
      `jeudi 3${NO_BREAK_SPACE}décembre`,
    );
  });

  it('writes another year, and the first day of a month', () => {
    expect(plain(formatMoveDay({ date: '2027-01-01', today: TODAY }))).toBe(
      'vendredi 1er janvier 2027',
    );
  });

  it.each(['', 'demain', '2026-13-40'])('writes nothing for the day %j', (date) => {
    expect(formatMoveDay({ date, today: TODAY })).toBe('');
    expect(formatMoveMoment({ date, time: '12:00', today: TODAY })).toBe('');
  });
});

describe('describePlannedDate', () => {
  const post = { title: 'Portrait de verrier', scheduled_at: '2026-12-03T11:00:00Z' };

  it('names the post and its date', () => {
    const text = describePlannedDate({ post, timeZone: PARIS, today: TODAY });

    expect(plain(text)).toBe('« Portrait de verrier » est prévue le jeudi 3 décembre à 12 h 00.');
    expect(text).toContain(`«${NO_BREAK_SPACE}Portrait de verrier${NO_BREAK_SPACE}»`);
    expect(text).toContain(`12${NO_BREAK_SPACE}h${NO_BREAK_SPACE}00`);
  });

  it.each([null, '', '   '])('says « Cette publication » for the title %j', (title) => {
    expect(
      plain(describePlannedDate({ post: { ...post, title }, timeZone: PARIS, today: TODAY })),
    ).toBe('Cette publication est prévue le jeudi 3 décembre à 12 h 00.');
  });

  it('writes nothing without a date', () => {
    const undated = { ...post, scheduled_at: null };

    expect(describePlannedDate({ post: undated, timeZone: PARIS, today: TODAY })).toBe('');
  });
});

describe('getMoveLabel', () => {
  it('names the post, when it has a title', () => {
    expect(plain(getMoveLabel('Portrait de verrier'))).toBe('Déplacer « Portrait de verrier »');
    expect(getMoveLabel('  ')).toBe('Déplacer');
  });
});

describe('describeChosenDate', () => {
  it('writes the date chosen', () => {
    const chosen = { date: '2026-12-05', time: '12:00', today: TODAY, isDaily: false };

    expect(plain(describeChosenDate(chosen))).toBe('Samedi 5 décembre à 12 h 00');
  });

  it('says that the rest of a daily series follows', () => {
    const chosen = { date: '2026-12-08', time: '18:00', today: TODAY, isDaily: true };

    expect(plain(describeChosenDate(chosen))).toBe(
      'Cette publication se répète chaque jour. Les suivantes partiront à partir du mardi 8 décembre, à 18 h 00.',
    );
  });

  it.each([
    { date: '', time: '12:00' },
    { date: '2026-12-05', time: '' },
  ])('writes nothing for %j', (chosen) => {
    expect(describeChosenDate({ ...chosen, today: TODAY, isDaily: false })).toBe('');
    expect(describeChosenDate({ ...chosen, today: TODAY, isDaily: true })).toBe('');
  });
});

describe('describeMove', () => {
  const post = {
    scheduled_at: '2026-12-05T11:00:00Z',
    status: 'scheduled',
    repeat_rule: null,
  } as const;

  it.each([
    [post, 'Publication déplacée au samedi 5 décembre à 12 h 00.'],
    [
      { ...post, status: 'pending_review' },
      'Publication déplacée au samedi 5 décembre à 12 h 00. Elle reste à valider.',
    ],
    [
      { ...post, repeat_rule: 'daily' },
      'Publication quotidienne déplacée au samedi 5 décembre à 12 h 00. Les suivantes partiront chaque jour à cette heure.',
    ],
    [
      { ...post, status: 'pending_review', repeat_rule: 'daily' },
      'Publication quotidienne déplacée au samedi 5 décembre à 12 h 00. Elle reste à valider.',
    ],
  ] as const)('writes the toast of %j', (moved, expected) => {
    expect(plain(describeMove({ post: moved, timeZone: PARIS, now: NOW }))).toBe(expected);
  });

  it('writes the toast of a move undone', () => {
    expect(plain(describeUndoneMove({ post, timeZone: PARIS, now: NOW }))).toBe(
      'Déplacement annulé : la publication est de nouveau prévue le samedi 5 décembre à 12 h 00.',
    );
  });
});
