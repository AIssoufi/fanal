import { describe, expect, it } from 'vitest';

import { MS_PER_HOUR } from '../../constants/dates';
import { MOCK_LAMP_ALT_TEXT, MOCK_MEDIA_SEEDS } from '../media/constants';
import { mockMediaState } from '../media/state';
import { MOCK_POST_SEEDS, MOCK_WORKSPACE_ID } from './constants';
import type { MockPostSeed } from './types';
import {
  findMockPost,
  isEditableStatus,
  keepsMockPost,
  listMockPosts,
  readMockPostFilters,
  stampMockChange,
  toMockPost,
} from './utils';

/** Time of the requests of the tests: 3 December 2026, 08:00 UTC. */
const NOW = Date.UTC(2026, 11, 3, 8);

/**
 * Gives a post of the mocks that a test needs.
 *
 * @param index Rank of the post among the seeds.
 * @returns The seed of the post.
 */
function seedAt(index: number): MockPostSeed {
  const seed = MOCK_POST_SEEDS[index];
  if (!seed) {
    throw new Error(`No seed at ${String(index)}.`);
  }
  return seed;
}

/** First post of the mocks, a thread of three messages on X. */
const THREAD = seedAt(0);

/** Filters that keep every post. */
const ANY = readMockPostFilters(new URL('http://api.test/posts'));

describe('readMockPostFilters', () => {
  it('reads the repeated statuses, the network, the trimmed text and the order', () => {
    const url = new URL(
      'http://api.test/posts?status=draft&status=failed&network=x&q=+Fil+&sort=scheduled',
    );

    expect(readMockPostFilters(url)).toEqual({
      statuses: ['draft', 'failed'],
      network: 'x',
      query: 'Fil',
      sort: 'scheduled',
    });
  });

  it.each(['', 'title', 'SCHEDULED'])('sorts by update for the order %j', (sort) => {
    const url = new URL(`http://api.test/posts?sort=${sort}`);

    expect(readMockPostFilters(url).sort).toBe('updated');
  });

  it('keeps everything without parameters', () => {
    expect(ANY).toEqual({ statuses: [], network: null, query: '', sort: 'updated' });
  });
});

describe('toMockPost', () => {
  it('dates the change from the time of the request, and lists the accounts', () => {
    const post = toMockPost({ seed: THREAD, now: NOW });

    expect(post.updated_at).toBe(new Date(NOW - 2 * MS_PER_HOUR).toISOString());
    expect(post.created_at).toBe(post.updated_at);
    expect(post.targets).toEqual([
      expect.objectContaining({ network: 'x', display_name: 'Maison Lumen', status: 'pending' }),
    ]);
    expect(post.thread).toEqual(THREAD.thread);
    expect(post.thread).not.toBe(THREAD.thread);
    expect(post.media).toEqual([]);
  });

  it('gives the media of the library in their order, without the unknown ones', () => {
    const [lamp, oven] = MOCK_MEDIA_SEEDS;
    const seed = { ...THREAD, mediaIds: [oven?.id ?? '', 'inconnu', lamp?.id ?? ''] };
    mockMediaState.altTexts.set(oven?.id ?? '', 'Le four allumé');

    const { media } = toMockPost({ seed, now: NOW });

    expect(media.map(({ name, alt_text }) => [name, alt_text])).toEqual([
      ['Le four de l’atelier', 'Le four allumé'],
      ['Suspension Opaline', MOCK_LAMP_ALT_TEXT],
    ]);
  });
});

describe('stampMockChange', () => {
  it('dates the change from the request, and keeps the creation counted back from the age', () => {
    const changed = stampMockChange({ seed: THREAD, now: NOW });
    const post = toMockPost({ seed: changed, now: NOW + MS_PER_HOUR });

    expect(changed).toEqual({ ...THREAD, createdAt: NOW - 2 * MS_PER_HOUR, changedAt: NOW });
    expect(post.created_at).toBe(new Date(NOW - 2 * MS_PER_HOUR).toISOString());
    expect(post.updated_at).toBe(new Date(NOW).toISOString());
  });

  it('keeps the creation of a post changed before', () => {
    const seed = { ...THREAD, createdAt: NOW - 5 * MS_PER_HOUR, changedAt: NOW - MS_PER_HOUR };

    expect(stampMockChange({ seed, now: NOW })).toEqual({ ...seed, changedAt: NOW });
  });
});

describe('keepsMockPost', () => {
  it.each([
    [{ ...ANY, statuses: ['draft'] }, true],
    [{ ...ANY, statuses: ['scheduled'] }, false],
    [{ ...ANY, network: 'x' }, true],
    [{ ...ANY, network: 'facebook' }, false],
    [{ ...ANY, query: 'CANNE' }, true],
    [{ ...ANY, query: 'refroidissement' }, true],
    [{ ...ANY, query: 'lustre' }, false],
    [ANY, true],
  ])('applies the filters %j', (filters, kept) => {
    expect(keepsMockPost({ post: THREAD, filters })).toBe(kept);
  });

  it('searches no title for a post without one', () => {
    const untitled = { ...THREAD, title: null };

    expect(keepsMockPost({ post: untitled, filters: { ...ANY, query: 'fil :' } })).toBe(false);
  });
});

describe('listMockPosts', () => {
  it('lists nothing for another workspace', () => {
    const state = { deletedIds: new Set<string>(), savedPosts: new Map() };

    expect(listMockPosts({ state, workspaceId: 'other', filters: ANY, now: NOW })).toEqual({
      items: [],
    });
  });

  it('leaves the deleted posts out', () => {
    const state = { deletedIds: new Set([THREAD.id]), savedPosts: new Map() };

    const { items } = listMockPosts({
      state,
      workspaceId: MOCK_WORKSPACE_ID,
      filters: ANY,
      now: NOW,
    });

    expect(items.map(({ id }) => id)).not.toContain(THREAD.id);
    expect(items).toHaveLength(MOCK_POST_SEEDS.length - 1);
  });
});

describe('findMockPost', () => {
  const state = { deletedIds: new Set(['deleted']), savedPosts: new Map() };

  it('finds a post of the workspace', () => {
    expect(findMockPost({ state, workspaceId: MOCK_WORKSPACE_ID, postId: THREAD.id })).toBe(THREAD);
  });

  it.each([
    [MOCK_WORKSPACE_ID, 'unknown'],
    [MOCK_WORKSPACE_ID, 'deleted'],
    [MOCK_WORKSPACE_ID, undefined],
    [MOCK_WORKSPACE_ID, [THREAD.id]],
    ['other', THREAD.id],
  ])('finds nothing in %s for %j', (workspaceId, postId) => {
    expect(findMockPost({ state, workspaceId, postId })).toBeUndefined();
  });
});

describe('isEditableStatus', () => {
  it.each([
    ['draft', true],
    ['changes_requested', true],
    ['pending_review', false],
    ['scheduled', false],
    ['published', false],
    ['failed', false],
  ] as const)('tells whether a %s post may go', (status, editable) => {
    expect(isEditableStatus(status)).toBe(editable);
  });
});
