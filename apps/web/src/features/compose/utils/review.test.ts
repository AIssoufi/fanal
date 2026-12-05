import { describe, expect, it } from 'vitest';

import type { PostEventResponse } from '../../../api/types';
import type { ComposeMode } from '../store/types';
import {
  findRequestedChanges,
  formatRequestedChanges,
  getAllowedMode,
  getPhonePrimaryLabel,
  getPrimaryLabel,
} from './review';

/** Request of changes of Camille Roux, as the history of the API gives it. */
const REQUEST: PostEventResponse = {
  kind: 'changes_requested',
  member: { id: 'camille', name: 'Camille Roux' },
  at: '2026-12-04T09:00:00Z',
  comment: 'Ajoutez le prix des suspensions.',
};

/** Submission of Hugo Martin, before the request. */
const SUBMISSION: PostEventResponse = {
  kind: 'submitted',
  member: { id: 'hugo', name: 'Hugo Martin' },
  at: '2026-12-03T17:42:00Z',
  comment: null,
};

describe('getAllowedMode', () => {
  it.each<[ComposeMode, boolean, ComposeMode]>([
    ['now', true, 'schedule'],
    ['schedule', true, 'schedule'],
    ['draft', true, 'draft'],
    ['now', false, 'now'],
    ['schedule', false, 'schedule'],
    ['draft', false, 'draft'],
  ])('keeps %s for a review %s as %s', (mode, requiresReview, allowed) => {
    expect(getAllowedMode({ mode, requiresReview })).toBe(allowed);
  });
});

describe('getPrimaryLabel', () => {
  it.each<[ComposeMode, boolean, string]>([
    ['schedule', true, 'Soumettre pour validation'],
    ['now', true, 'Soumettre pour validation'],
    ['draft', true, 'Enregistrer le brouillon'],
    ['schedule', false, 'Programmer'],
    ['now', false, 'Publier maintenant'],
    ['draft', false, 'Enregistrer le brouillon'],
  ])('labels %s for a review %s %j', (mode, requiresReview, label) => {
    expect(getPrimaryLabel({ mode, requiresReview })).toBe(label);
  });
});

describe('getPhonePrimaryLabel', () => {
  it.each<[number, string]>([
    [3, 'Programmer sur 3 comptes'],
    [2, 'Programmer sur 2 comptes'],
    [1, 'Programmer sur 1 compte'],
    [0, 'Programmer'],
    [-2, 'Programmer'],
    [1.5, 'Programmer'],
    [Number.NaN, 'Programmer'],
  ])('tells %d accounts in « Programmer »', (accountCount, label) => {
    expect(getPhonePrimaryLabel({ mode: 'schedule', requiresReview: false, accountCount })).toBe(
      label,
    );
  });

  it.each<[ComposeMode, boolean, string]>([
    ['now', false, 'Publier maintenant'],
    ['draft', false, 'Enregistrer le brouillon'],
    ['schedule', true, 'Soumettre pour validation'],
  ])('keeps the label of %s for a review %s: %j', (mode, requiresReview, label) => {
    expect(getPhonePrimaryLabel({ mode, requiresReview, accountCount: 3 })).toBe(label);
  });
});

describe('findRequestedChanges', () => {
  it('finds the request of changes that comes last', () => {
    expect(findRequestedChanges([REQUEST, SUBMISSION])).toBe(REQUEST);
  });

  it.each<[string, readonly PostEventResponse[] | undefined]>([
    ['a submission after it', [SUBMISSION, REQUEST]],
    ['an approval after it', [{ ...REQUEST, kind: 'approved', comment: null }, REQUEST]],
    ['the writing of the draft only', [{ ...SUBMISSION, kind: 'created' }]],
    ['an empty history', []],
    ['no history yet', undefined],
  ])('finds none with %s', (_case, items) => {
    expect(findRequestedChanges(items)).toBeNull();
  });
});

describe('formatRequestedChanges', () => {
  it('quotes the comment after the name of the admin', () => {
    expect(formatRequestedChanges(REQUEST)).toBe(
      'Camille Roux demande des modifications : « Ajoutez le prix des suspensions. »',
    );
  });

  it('trims the comment and keeps its lines', () => {
    expect(formatRequestedChanges({ ...REQUEST, comment: '  Le prix.\nLa teinte.  ' })).toBe(
      'Camille Roux demande des modifications : « Le prix.\nLa teinte. »',
    );
  });

  it.each([null, '', '   '])('ends the sentence without a comment %j', (comment) => {
    expect(formatRequestedChanges({ ...REQUEST, comment })).toBe(
      'Camille Roux demande des modifications.',
    );
  });

  it.each([null, { id: 'gone', name: '  ' }])('names an admin without their name %j', (member) => {
    expect(formatRequestedChanges({ ...REQUEST, member })).toBe(
      'Un administrateur demande des modifications : « Ajoutez le prix des suspensions. »',
    );
  });
});
