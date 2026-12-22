import { describe, expect, it } from 'vitest';

import { MS_PER_HOUR } from '../../constants/dates';
import { MOCK_SOCIAL_ACCOUNTS } from '../accounts/constants';
import { mockAccountsState } from '../accounts/state';
import { connectMockAccount } from '../accounts/utils';
import { MOCK_LAMP_ALT_TEXT, MOCK_MEDIA_SEEDS } from '../media/constants';
import { mockMediaState } from '../media/state';
import { MOCK_POST_SEEDS, MOCK_UNTRIED_TARGET, MOCK_WORKSPACE_ID } from './constants';
import type { MockPostSeed, MockPostsState } from './types';
import {
  findMockPost,
  getMockPostWorkspaceId,
  isEditableStatus,
  keepsMockPost,
  listMockPosts,
  listWorkspaceMockPosts,
  readMockPostFilters,
  stampMockChange,
  toMockMove,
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

/** Workspace created during the session, as Atelier Morel by a sign-up with Google. */
const NEW_WORKSPACE_ID = 'atelier-morel';

/** Draft written in the workspace created during the session, an hour before the requests. */
const NEW_DRAFT: MockPostSeed = {
  id: 'brouillon-atelier',
  workspaceId: NEW_WORKSPACE_ID,
  title: null,
  body: 'Premier texte de l’atelier',
  thread: [],
  status: 'draft',
  networks: [],
  author: { id: 'jade', name: 'Jade Morel' },
  scheduledAt: null,
  changedAgoMs: 0,
  changedAt: NOW - MS_PER_HOUR,
  createdAt: NOW - MS_PER_HOUR,
};

/** Draft written in Maison Lumen through the mocks, which names its workspace. */
const LUMEN_DRAFT: MockPostSeed = {
  ...NEW_DRAFT,
  id: 'brouillon-lumen',
  workspaceId: MOCK_WORKSPACE_ID,
  author: { id: 'camille', name: 'Camille Roux' },
};

/**
 * Builds a state of the mocks holding written posts, none deleted.
 *
 * @param posts Posts written through the mocks.
 * @returns The state.
 */
function stateWith(posts: readonly MockPostSeed[]): MockPostsState {
  return { deletedIds: new Set(), savedPosts: new Map(posts.map((post) => [post.id, post])) };
}

/**
 * Gives the ids of a list of posts.
 *
 * @param posts Posts of the mocks, or as the API answers them.
 * @returns Their ids, in their order.
 */
function idsOf(posts: readonly { id: string }[]): string[] {
  return posts.map(({ id }) => id);
}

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

describe('toMockMove', () => {
  const AHEAD = new Date(NOW + 1).toISOString();
  const REACHED = new Date(NOW).toISOString();

  it.each([
    { status: 'draft', scheduledAt: null, reason: null },
    { status: 'draft', scheduledAt: REACHED, reason: null },
    { status: 'changes_requested', scheduledAt: AHEAD, reason: null },
    { status: 'pending_review', scheduledAt: REACHED, reason: null },
    { status: 'scheduled', scheduledAt: AHEAD, reason: null },
    { status: 'scheduled', scheduledAt: REACHED, reason: 'being_sent' },
    { status: 'published', scheduledAt: REACHED, reason: 'published' },
    { status: 'failed', scheduledAt: REACHED, reason: 'failed' },
  ] as const)(
    'gives $reason for a $status post planned at $scheduledAt',
    ({ status, scheduledAt, reason }) => {
      expect(toMockMove({ seed: { ...THREAD, status, scheduledAt }, now: NOW })).toEqual({
        allowed: reason === null,
        reason,
      });
    },
  );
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

  it('gives the accounts of Maison Lumen to its posts, with how the publishing went', () => {
    const seed: MockPostSeed = {
      ...THREAD,
      networks: ['facebook', 'tiktok'],
      targets: { facebook: { ...MOCK_UNTRIED_TARGET, status: 'published' } },
    };

    expect(toMockPost({ seed, now: NOW }).targets).toEqual([
      expect.objectContaining({
        account_id: MOCK_SOCIAL_ACCOUNTS.facebook,
        network: 'facebook',
        display_name: 'Maison Lumen',
        handle: '@maisonlumen',
        status: 'published',
      }),
      expect.objectContaining({
        account_id: MOCK_SOCIAL_ACCOUNTS.tiktok,
        display_name: 'lumen.atelier',
        handle: '@lumen.atelier',
        status: 'pending',
      }),
    ]);
  });

  it('gives a post of a workspace created during the session the accounts of that workspace', () => {
    const facebook = connectMockAccount({
      state: mockAccountsState,
      workspaceId: NEW_WORKSPACE_ID,
      workspaceName: 'Atelier Morel',
      network: 'facebook',
      now: NOW,
    });
    const seed: MockPostSeed = { ...NEW_DRAFT, networks: ['facebook'] };

    expect(toMockPost({ seed, now: NOW }).targets).toEqual([
      expect.objectContaining({
        account_id: facebook.id,
        network: 'facebook',
        display_name: 'Atelier Morel',
        handle: '@ateliermorel',
        status: 'pending',
      }),
    ]);
  });

  it('shows the name in Fanal of an account renamed since, and a disconnected one', () => {
    const accounts = mockAccountsState.accounts.map((account) => {
      if (account.id === MOCK_SOCIAL_ACCOUNTS.x) {
        return { ...account, display_name: 'Lumen sur X' };
      }
      if (account.id === MOCK_SOCIAL_ACCOUNTS.facebook) {
        return { ...account, status: 'disconnected' as const };
      }
      return account;
    });
    mockAccountsState.accounts = accounts;
    const seed: MockPostSeed = { ...THREAD, networks: ['facebook', 'x'] };

    expect(toMockPost({ seed, now: NOW }).targets).toMatchObject([
      { account_id: MOCK_SOCIAL_ACCOUNTS.facebook, display_name: 'Maison Lumen' },
      { account_id: MOCK_SOCIAL_ACCOUNTS.x, display_name: 'Lumen sur X' },
    ]);
  });

  it('gives no account for a network on which the workspace never had one', () => {
    const seed: MockPostSeed = { ...NEW_DRAFT, networks: ['facebook', 'x'] };

    expect(toMockPost({ seed, now: NOW }).targets).toEqual([]);
    expect(toMockPost({ seed: { ...THREAD, networks: [] }, now: NOW }).targets).toEqual([]);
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

describe('getMockPostWorkspaceId', () => {
  it('gives Maison Lumen to a post of the mockups, which names no workspace', () => {
    expect(THREAD.workspaceId).toBeUndefined();
    expect(getMockPostWorkspaceId(THREAD)).toBe(MOCK_WORKSPACE_ID);
  });

  it('gives a post written through the mocks its own workspace', () => {
    expect(getMockPostWorkspaceId(NEW_DRAFT)).toBe(NEW_WORKSPACE_ID);
    expect(getMockPostWorkspaceId(LUMEN_DRAFT)).toBe(MOCK_WORKSPACE_ID);
  });

  it('keeps an empty workspace rather than giving the post to Maison Lumen', () => {
    expect(getMockPostWorkspaceId({ ...NEW_DRAFT, workspaceId: '' })).toBe('');
  });
});

describe('listWorkspaceMockPosts', () => {
  const state = stateWith([NEW_DRAFT, LUMEN_DRAFT]);

  it('gives Maison Lumen the posts of the mockups and its own written ones', () => {
    const ids = idsOf(listWorkspaceMockPosts({ state, workspaceId: MOCK_WORKSPACE_ID }));

    expect(ids).toEqual([...idsOf(MOCK_POST_SEEDS), LUMEN_DRAFT.id]);
  });

  it('gives a workspace created during the session the posts written in it alone', () => {
    expect(listWorkspaceMockPosts({ state, workspaceId: NEW_WORKSPACE_ID })).toEqual([NEW_DRAFT]);
  });

  it.each(['autre-espace', ''])('gives nothing to the workspace %j, which wrote none', (id) => {
    expect(listWorkspaceMockPosts({ state, workspaceId: id })).toEqual([]);
  });

  it('leaves out a deleted post of a workspace created during the session', () => {
    const deleted = { ...state, deletedIds: new Set([NEW_DRAFT.id]) };

    expect(listWorkspaceMockPosts({ state: deleted, workspaceId: NEW_WORKSPACE_ID })).toEqual([]);
  });
});

describe('listMockPosts', () => {
  it('lists nothing for another workspace', () => {
    const state = { deletedIds: new Set<string>(), savedPosts: new Map() };

    expect(listMockPosts({ state, workspaceId: 'other', filters: ANY, now: NOW })).toEqual({
      items: [],
    });
  });

  it('lists the drafts written in a workspace created during the session, and those alone', () => {
    const state = stateWith([NEW_DRAFT, LUMEN_DRAFT]);

    const { items } = listMockPosts({
      state,
      workspaceId: NEW_WORKSPACE_ID,
      filters: { ...ANY, statuses: ['draft'] },
      now: NOW,
    });

    expect(items).toEqual([toMockPost({ seed: NEW_DRAFT, now: NOW })]);
  });

  it('keeps the drafts of a workspace created during the session out of Maison Lumen', () => {
    const { items } = listMockPosts({
      state: stateWith([NEW_DRAFT]),
      workspaceId: MOCK_WORKSPACE_ID,
      filters: ANY,
      now: NOW,
    });

    expect(idsOf(items)).not.toContain(NEW_DRAFT.id);
    expect(items).toHaveLength(MOCK_POST_SEEDS.length);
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
  const state = { ...stateWith([NEW_DRAFT]), deletedIds: new Set(['deleted']) };

  it('finds a post of the workspace', () => {
    expect(findMockPost({ state, workspaceId: MOCK_WORKSPACE_ID, postId: THREAD.id })).toBe(THREAD);
  });

  it('finds a draft written in a workspace created during the session', () => {
    expect(findMockPost({ state, workspaceId: NEW_WORKSPACE_ID, postId: NEW_DRAFT.id })).toBe(
      NEW_DRAFT,
    );
  });

  it.each([
    [MOCK_WORKSPACE_ID, 'unknown'],
    [MOCK_WORKSPACE_ID, 'deleted'],
    [MOCK_WORKSPACE_ID, undefined],
    [MOCK_WORKSPACE_ID, ''],
    [MOCK_WORKSPACE_ID, [THREAD.id]],
    [MOCK_WORKSPACE_ID, NEW_DRAFT.id],
    [NEW_WORKSPACE_ID, THREAD.id],
    [NEW_WORKSPACE_ID, [NEW_DRAFT.id]],
    ['other', THREAD.id],
    ['other', NEW_DRAFT.id],
  ])('finds nothing in %s for %j', (workspaceId, postId) => {
    expect(findMockPost({ state, workspaceId, postId })).toBeUndefined();
  });

  it('finds nothing once the draft of a workspace created during the session is deleted', () => {
    const deleted = { ...state, deletedIds: new Set([NEW_DRAFT.id]) };

    expect(
      findMockPost({ state: deleted, workspaceId: NEW_WORKSPACE_ID, postId: NEW_DRAFT.id }),
    ).toBeUndefined();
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
