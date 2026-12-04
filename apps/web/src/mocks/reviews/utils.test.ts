import { describe, expect, it } from 'vitest';

import type { PostEventResponse } from '../../api/types';
import { HUGO, MOCK_POST_SEEDS } from '../posts/constants';
import type { MockPostSeed } from '../posts/types';
import type { MockReviewsState } from './types';
import { addMockEvent, getMockSeedEvents, listMockEvents, listMockHistory } from './utils';

/** Time of the requests of the tests: Friday 4 December 2026, 10:00 in Paris. */
const NOW = Date.parse('2026-12-04T09:00:00Z');

/** One day, in milliseconds. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** "Nouvelles suspensions", which Hugo Martin submitted a day before the requests. */
const PENDING = MOCK_POST_SEEDS.find(({ status }) => status === 'pending_review');

/** A draft of the mocks, never submitted. */
const DRAFT = MOCK_POST_SEEDS.find(({ status }) => status === 'draft');

/** Request of changes of Camille Roux. */
const REQUEST: PostEventResponse = {
  kind: 'changes_requested',
  member: { id: 'camille', name: 'Camille Roux' },
  at: '2026-12-04T09:00:00Z',
  comment: 'Ajoutez le prix.',
};

/**
 * Gives a seed of the mocks found by its status, or fails the test.
 *
 * @param seed Seed that the mocks should hold.
 * @returns The seed.
 */
function required(seed: MockPostSeed | undefined): MockPostSeed {
  if (!seed) {
    throw new Error('The mocks lack a post of the tests.');
  }
  return seed;
}

/**
 * Builds an empty state of the reviews.
 *
 * @returns The state, without events.
 */
function emptyState(): MockReviewsState {
  return { events: new Map() };
}

describe('getMockSeedEvents', () => {
  it('has a post that waits submitted by its author at its last change', () => {
    expect(getMockSeedEvents({ seed: required(PENDING), now: NOW })).toEqual([
      {
        kind: 'submitted',
        member: { id: HUGO.id, name: HUGO.name },
        at: new Date(NOW - DAY_MS).toISOString(),
        comment: null,
      },
    ]);
  });

  it('prefers the time of a change saved by a request', () => {
    const seed = { ...required(PENDING), changedAt: NOW - 1000 };

    expect(getMockSeedEvents({ seed, now: NOW })[0]?.at).toBe(new Date(NOW - 1000).toISOString());
  });

  it.each(['draft', 'changes_requested', 'scheduled', 'published', 'failed'] as const)(
    'gives no event to a post %s',
    (status) => {
      expect(getMockSeedEvents({ seed: { ...required(DRAFT), status }, now: NOW })).toEqual([]);
    },
  );
});

describe('listMockHistory', () => {
  it('lists the latest event first, down to the writing of the draft', () => {
    const state = emptyState();
    const seed = required(PENDING);
    addMockEvent({ state, seed, now: NOW, event: REQUEST });

    const { items } = listMockHistory({ state, seed, now: NOW });

    expect(items.map(({ kind }) => kind)).toEqual(['changes_requested', 'submitted', 'created']);
    expect(items[2]).toEqual({
      kind: 'created',
      member: { id: HUGO.id, name: HUGO.name },
      at: new Date(NOW - DAY_MS).toISOString(),
      comment: null,
    });
  });

  it('dates the writing of a post at its creation when it has one', () => {
    const seed = { ...required(DRAFT), createdAt: NOW - 3 * DAY_MS };

    const { items } = listMockHistory({ state: emptyState(), seed, now: NOW });

    expect(items).toHaveLength(1);
    expect(items[0]?.at).toBe(new Date(NOW - 3 * DAY_MS).toISOString());
  });

  it('keeps the events of a post to itself', () => {
    const state = emptyState();
    addMockEvent({ state, seed: required(DRAFT), now: NOW, event: REQUEST });

    expect(listMockEvents({ state, seed: required(PENDING), now: NOW })).toHaveLength(1);
    expect(listMockEvents({ state, seed: required(PENDING), now: NOW })[0]?.kind).toBe('submitted');
  });

  it('does not change the events kept when it reverses them', () => {
    const state = emptyState();
    const seed = required(DRAFT);
    addMockEvent({ state, seed, now: NOW, event: { ...REQUEST, kind: 'submitted' } });
    addMockEvent({ state, seed, now: NOW, event: REQUEST });

    listMockHistory({ state, seed, now: NOW });

    expect(state.events.get(seed.id)?.map(({ kind }) => kind)).toEqual([
      'submitted',
      'changes_requested',
    ]);
  });
});
