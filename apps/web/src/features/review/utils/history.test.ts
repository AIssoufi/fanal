import { describe, expect, it } from 'vitest';

import type { PostEventResponse, PostEventKind } from '../../../api/types';
import {
  findSubmission,
  formatSubmissionLine,
  getCancellableVerdict,
  getSubmitterName,
  toHistoryLine,
} from './history';

/** Time of the display: Thursday 3 December 2026, 9:00 in Paris, as in the mockups. */
const NOW = Date.parse('2026-12-03T08:00:00Z');

/** Time zone of the demo. */
const PARIS = 'Europe/Paris';

/** Hugo Martin, the editor of the Review mockup. */
const HUGO = { id: 'hugo', name: 'Hugo Martin' };

/** Camille Roux, the admin of the demo. */
const CAMILLE = { id: 'camille', name: 'Camille Roux' };

/**
 * Builds an event of the history.
 *
 * @param event What changes from a submission of Hugo, yesterday at 17 h 42.
 * @returns The event.
 */
function eventOf(event: Partial<PostEventResponse> = {}): PostEventResponse {
  return { kind: 'submitted', member: HUGO, at: '2026-12-02T16:42:00Z', comment: null, ...event };
}

describe('findSubmission', () => {
  it('finds the latest submission, after a decision', () => {
    const latest = eventOf({ at: '2026-12-02T16:42:00Z' });
    const items = [
      latest,
      eventOf({ kind: 'changes_requested', member: CAMILLE }),
      eventOf({ at: '2026-12-01T09:00:00Z' }),
      eventOf({ kind: 'created' }),
    ];

    expect(findSubmission(items)).toBe(latest);
  });

  it.each([[undefined], [[]], [[eventOf({ kind: 'created' })]]])('finds none in %j', (items) => {
    expect(findSubmission(items)).toBeUndefined();
  });
});

describe('getCancellableVerdict', () => {
  /** History of a post that Camille approved after Hugo submitted it. */
  const APPROVED = [
    eventOf({ kind: 'approved', member: CAMILLE }),
    eventOf(),
    eventOf({ kind: 'created' }),
  ];

  it.each(['approved', 'changes_requested'] as const)(
    'gives the latest decision, %s, that the admin may cancel',
    (kind) => {
      const items = [eventOf({ kind, member: CAMILLE }), eventOf()];

      expect(getCancellableVerdict({ items, canCancel: true, status: 'draft' })).toBe(kind);
    },
  );

  it.each([false, undefined])('gives nothing when the API says %j', (canCancel) => {
    expect(getCancellableVerdict({ items: APPROVED, canCancel, status: 'scheduled' })).toBe(
      undefined,
    );
  });

  it('gives nothing for a post that waits again for its review', () => {
    expect(
      getCancellableVerdict({ items: APPROVED, canCancel: true, status: 'pending_review' }),
    ).toBeUndefined();
  });

  it.each([
    ['a submission', [eventOf(), eventOf({ kind: 'created' })]],
    ['an empty history', []],
    ['no history', undefined],
  ])('gives nothing when the latest event is %s', (_label, items) => {
    expect(getCancellableVerdict({ items, canCancel: true, status: 'scheduled' })).toBeUndefined();
  });

  it('trusts the API when the state of the post is unknown', () => {
    expect(getCancellableVerdict({ items: APPROVED, canCancel: true, status: undefined })).toBe(
      'approved',
    );
  });
});

describe('getSubmitterName', () => {
  it('names who submitted last rather than the author', () => {
    const items = [eventOf({ member: { id: 'lea', name: ' Léa Moreau ' } }), eventOf()];

    expect(getSubmitterName({ items, author: HUGO })).toBe('Léa Moreau');
  });

  it('names the author when no submission was kept', () => {
    expect(getSubmitterName({ items: [eventOf({ kind: 'created' })], author: HUGO })).toBe(
      'Hugo Martin',
    );
    expect(getSubmitterName({ items: undefined, author: HUGO })).toBe('Hugo Martin');
  });

  it.each([
    ['a submitter who deleted their account', [eventOf({ member: null })], HUGO],
    ['a blank name', [eventOf({ member: { id: 'x', name: '  ' } })], HUGO],
    ['no submission nor author', [], null],
    ['nothing', undefined, undefined],
  ])('names none for %s', (_case, items, author) => {
    expect(getSubmitterName({ items, author })).toBeUndefined();
  });
});

describe('formatSubmissionLine', () => {
  it('writes who submitted, when, and when the post goes out, as the mockup', () => {
    expect(
      formatSubmissionLine({
        submission: eventOf(),
        scheduledAt: '2026-12-10T08:30:00Z',
        timeZone: PARIS,
        now: NOW,
      }),
    ).toBe('Soumise par Hugo Martin hier à 17 h 42 · prévue le jeudi 10 décembre à 09 h 30');
  });

  it('names a member who deleted their account « un ancien membre »', () => {
    expect(
      formatSubmissionLine({
        submission: eventOf({ member: null }),
        scheduledAt: '2026-12-10T08:30:00Z',
        timeZone: PARIS,
        now: NOW,
      }),
    ).toBe('Soumise par un ancien membre hier à 17 h 42 · prévue le jeudi 10 décembre à 09 h 30');
  });

  it('writes the planned date alone, capitalized, without a submission', () => {
    expect(
      formatSubmissionLine({
        submission: undefined,
        scheduledAt: '2026-12-10T08:30:00Z',
        timeZone: PARIS,
        now: NOW,
      }),
    ).toBe('Prévue le jeudi 10 décembre à 09 h 30');
  });

  it('writes the submission alone without a date, and nothing without both', () => {
    const params = { timeZone: PARIS, now: NOW };

    expect(formatSubmissionLine({ ...params, submission: eventOf(), scheduledAt: null })).toBe(
      'Soumise par Hugo Martin hier à 17 h 42',
    );
    expect(
      formatSubmissionLine({ ...params, submission: eventOf({ at: 'hier' }), scheduledAt: '' }),
    ).toBe('');
  });
});

describe('toHistoryLine', () => {
  it.each([
    ['created', 'a créé le brouillon'],
    ['submitted', 'a soumis la publication'],
    ['approved', 'a validé'],
    ['changes_requested', 'a demandé des modifications'],
  ] as const)('writes the event %s', (kind, what) => {
    expect(toHistoryLine({ event: eventOf({ kind }), timeZone: PARIS, now: NOW })).toEqual({
      who: 'Hugo Martin',
      what,
      when: 'hier 17 h 42',
    });
  });

  it('names a member who deleted their account « Un ancien membre »', () => {
    const line = toHistoryLine({ event: eventOf({ member: null }), timeZone: PARIS, now: NOW });

    expect(line.who).toBe('Un ancien membre');
  });

  it('says nothing of an unknown kind nor of a date that cannot be read', () => {
    const event = eventOf({ kind: 'deleted' as PostEventKind, at: 'hier' });

    expect(toHistoryLine({ event, timeZone: PARIS, now: NOW })).toEqual({
      who: 'Hugo Martin',
      what: '',
      when: '',
    });
  });
});
