import { describe, expect, it } from 'vitest';

import type { PostResponse, PostTargetResponse } from '../../../api/types';
import { MOCK_POST_SEEDS } from '../../../mocks/posts/constants';
import { toMockPost } from '../../../mocks/posts/utils';
import {
  formatCompactPendingLine,
  formatPendingAccounts,
  formatPendingCount,
  formatPendingLine,
} from './pending';

/** Time of the display: Thursday 3 December 2026, 9:00 in Paris, as in the mockups. */
const NOW = Date.parse('2026-12-03T08:00:00Z');

/** Time zone of the demo. */
const PARIS = 'Europe/Paris';

/**
 * Gives a post of the mocks that waits for a review.
 *
 * @param title Its title.
 * @returns The post, as the API gives it.
 */
function pendingPost(title: string): PostResponse {
  const seed = MOCK_POST_SEEDS.find((post) => post.title === title);
  if (!seed) {
    throw new Error(`No post ${title}.`);
  }
  return toMockPost({ seed, now: NOW });
}

/** "Nouvelles suspensions", on Facebook, LinkedIn and X on 10 December. */
const SUSPENSIONS = pendingPost('Nouvelles suspensions');

/** "Montage d’une suspension", on YouTube on 12 December. */
const MONTAGE = pendingPost('Montage d’une suspension');

describe('formatPendingCount', () => {
  it.each([
    [0, 'Aucune'],
    [1, '1 publication'],
    [2, '2 publications'],
    [12, '12 publications'],
  ])('writes %i as %j', (count, written) => {
    expect(formatPendingCount(count)).toBe(written);
  });

  it.each([[-1], [1.5], [Number.NaN], [Number.POSITIVE_INFINITY]])(
    'writes "Aucune" for %s',
    (count) => {
      expect(formatPendingCount(count)).toBe('Aucune');
    },
  );
});

describe('formatPendingAccounts', () => {
  it('names the network of an only account, and counts several', () => {
    expect(formatPendingAccounts(MONTAGE.targets)).toBe('YouTube');
    expect(formatPendingAccounts(SUSPENSIONS.targets)).toBe('3 comptes');
    expect(formatPendingAccounts(SUSPENSIONS.targets.slice(0, 2))).toBe('2 comptes');
  });

  it('writes nothing without account', () => {
    expect(formatPendingAccounts([])).toBe('');
    expect(formatPendingAccounts([undefined] as unknown as PostTargetResponse[])).toBe('');
  });
});

describe('formatPendingLine', () => {
  it('writes the author, the day and the accounts, as the Dashboard mockup', () => {
    expect(formatPendingLine({ post: SUSPENSIONS, timeZone: PARIS, now: NOW })).toBe(
      'Hugo Martin · prévue le 10 déc. sur 3 comptes',
    );
    expect(formatPendingLine({ post: MONTAGE, timeZone: PARIS, now: NOW })).toBe(
      'Hugo Martin · prévue le 12 déc. sur YouTube',
    );
  });

  it('names an author who deleted their account « Un ancien membre »', () => {
    const anonymous = { ...SUSPENSIONS, author: null };
    const blank = { ...SUSPENSIONS, author: { ...MONTAGE.author, name: '  ' } } as PostResponse;

    expect(formatPendingLine({ post: anonymous, timeZone: PARIS, now: NOW })).toBe(
      'Un ancien membre · prévue le 10 déc. sur 3 comptes',
    );
    expect(formatPendingLine({ post: blank, timeZone: PARIS, now: NOW })).toBe(
      'Un ancien membre · prévue le 10 déc. sur 3 comptes',
    );
  });

  it('leaves out what the post lacks', () => {
    const undated = { ...SUSPENSIONS, scheduled_at: null };
    const nowhere = { ...SUSPENSIONS, targets: [] };

    expect(formatPendingLine({ post: undated, timeZone: PARIS, now: NOW })).toBe(
      'Hugo Martin · 3 comptes',
    );
    expect(formatPendingLine({ post: nowhere, timeZone: PARIS, now: NOW })).toBe(
      'Hugo Martin · prévue le 10 déc.',
    );
  });

  it('writes nothing without a post, and no day at a time that is not one', () => {
    expect(formatPendingLine({ timeZone: PARIS, now: NOW })).toBe('');
    expect(formatPendingLine({ post: SUSPENSIONS, timeZone: PARIS, now: Number.NaN })).toBe(
      'Hugo Martin · 3 comptes',
    );
  });
});

describe('formatCompactPendingLine', () => {
  it('writes the author, the day and the accounts, as the TabletHome mockup', () => {
    expect(formatCompactPendingLine({ post: SUSPENSIONS, timeZone: PARIS, now: NOW })).toBe(
      'Hugo Martin · 10 déc. · 3 comptes',
    );
    expect(formatCompactPendingLine({ post: MONTAGE, timeZone: PARIS, now: NOW })).toBe(
      'Hugo Martin · 12 déc. · YouTube',
    );
  });

  it('names an author who deleted their account « Un ancien membre »', () => {
    const anonymous = { ...SUSPENSIONS, author: null };

    expect(formatCompactPendingLine({ post: anonymous, timeZone: PARIS, now: NOW })).toBe(
      'Un ancien membre · 10 déc. · 3 comptes',
    );
  });

  it('leaves out what the post lacks, and writes nothing without a post', () => {
    const undated = { ...SUSPENSIONS, scheduled_at: null };
    const nowhere = { ...SUSPENSIONS, targets: [] };

    expect(formatCompactPendingLine({ post: undated, timeZone: PARIS, now: NOW })).toBe(
      'Hugo Martin · 3 comptes',
    );
    expect(formatCompactPendingLine({ post: nowhere, timeZone: PARIS, now: NOW })).toBe(
      'Hugo Martin · 10 déc.',
    );
    expect(formatCompactPendingLine({ post: undefined, timeZone: PARIS, now: NOW })).toBe('');
  });
});
