import { describe, expect, it } from 'vitest';

import { MOCK_ACCOUNTS, MOCK_SOCIAL_ACCOUNTS } from '../accounts/constants';
import type { MockAccountsState, MockSocialAccount } from '../accounts/types';
import { connectMockAccount } from '../accounts/utils';
import { MOCK_MEDIA_SEEDS } from '../media/constants';
import { CAMILLE, MOCK_WORKSPACE_ID } from './constants';
import { applyMockPostValues, findMockNetworks, newMockPost, readMockPostValues } from './saving';

/** Time of the requests of the tests: 3 December 2026, 08:00 UTC. */
const NOW = Date.UTC(2026, 11, 3, 8);

/** Ids of the first two media of the library of the mocks. */
const [LAMP_ID = '', OVEN_ID = ''] = MOCK_MEDIA_SEEDS.map(({ id }) => id);

/** The five accounts of Maison Lumen, as the mocks of the accounts start. */
const LUMEN_ACCOUNTS: readonly MockSocialAccount[] = MOCK_ACCOUNTS.map((account) => ({
  ...account,
  workspaceId: MOCK_WORKSPACE_ID,
}));

/** Id of a workspace created during the session, Atelier Morel. */
const ATELIER_ID = 'atelier-morel';

/**
 * Connects the Facebook page and the X account of Atelier Morel through the Simulator, as a
 * workspace created during the session does on the accounts page.
 *
 * @returns Its two accounts, Facebook first.
 */
function connectAtelierAccounts(): MockSocialAccount[] {
  const state: MockAccountsState = { accounts: [] };
  const connect = (network: 'facebook' | 'x') =>
    connectMockAccount({
      state,
      workspaceId: ATELIER_ID,
      workspaceName: 'Atelier Morel',
      network,
      now: NOW,
    });
  return [connect('facebook'), connect('x')];
}

/**
 * Reads the values of a body sent by a member of Maison Lumen.
 *
 * @param body JSON body of the request.
 * @returns What {@link readMockPostValues} reads.
 */
function readValues(body: unknown) {
  return readMockPostValues({ body, accounts: LUMEN_ACCOUNTS });
}

describe('findMockNetworks', () => {
  it('gives the networks of the accounts in the order of the design system, each once', () => {
    const ids = [MOCK_SOCIAL_ACCOUNTS.x, MOCK_SOCIAL_ACCOUNTS.facebook, MOCK_SOCIAL_ACCOUNTS.x];

    expect(findMockNetworks({ accountIds: ids, accounts: LUMEN_ACCOUNTS })).toEqual([
      'facebook',
      'x',
    ]);
  });

  it('gives the networks of the accounts that the Simulator connected to a new workspace', () => {
    const accounts = connectAtelierAccounts();
    const accountIds = accounts.map(({ id }) => id).reverse();

    expect(findMockNetworks({ accountIds, accounts })).toEqual(['facebook', 'x']);
  });

  it('gives no network for no account, even in a workspace without any', () => {
    expect(findMockNetworks({ accountIds: [], accounts: LUMEN_ACCOUNTS })).toEqual([]);
    expect(findMockNetworks({ accountIds: [], accounts: [] })).toEqual([]);
  });

  it.each([['inconnu'], [''], [42], [null], [undefined], [{ id: MOCK_SOCIAL_ACCOUNTS.x }]])(
    'refuses an account that is not one of the workspace (%j)',
    (id) => {
      const accountIds = [MOCK_SOCIAL_ACCOUNTS.x, id];

      expect(findMockNetworks({ accountIds, accounts: LUMEN_ACCOUNTS })).toBeUndefined();
    },
  );

  it('refuses an account of Maison Lumen sent from another workspace, and the reverse', () => {
    const atelierAccounts = connectAtelierAccounts();
    const [atelierFacebook] = atelierAccounts;

    expect(
      findMockNetworks({ accountIds: [MOCK_SOCIAL_ACCOUNTS.x], accounts: atelierAccounts }),
    ).toBeUndefined();
    expect(
      findMockNetworks({ accountIds: [atelierFacebook?.id], accounts: LUMEN_ACCOUNTS }),
    ).toBeUndefined();
    expect(
      findMockNetworks({ accountIds: [MOCK_SOCIAL_ACCOUNTS.x], accounts: [] }),
    ).toBeUndefined();
  });
});

describe('readMockPostValues', () => {
  it('reads the accounts of a workspace created during the session', () => {
    const accounts = connectAtelierAccounts();
    const accountIds = accounts.map(({ id }) => id);

    expect(readMockPostValues({ body: { account_ids: accountIds }, accounts })).toEqual({
      values: { networks: ['facebook', 'x'] },
    });
    expect(
      readMockPostValues({ body: { account_ids: [MOCK_SOCIAL_ACCOUNTS.x] }, accounts }),
    ).toEqual({ issues: [{ field: 'account_ids', code: 'unknown_account' }] });
  });

  it('reads only the fields given', () => {
    expect(readValues({ body: 'Bonjour' })).toEqual({ values: { body: 'Bonjour' } });
  });

  it('reads every value of a full body', () => {
    const result = readValues({
      title: '  Live  ',
      body: 'Texte',
      scheduled_at: '2026-12-04T17:30:00+01:00',
      account_ids: [MOCK_SOCIAL_ACCOUNTS.linkedin],
      repeat_rule: 'daily',
    });

    expect(result).toEqual({
      values: {
        title: 'Live',
        body: 'Texte',
        scheduledAt: '2026-12-04T16:30:00.000Z',
        networks: ['linkedin'],
        repeatRule: 'daily',
      },
    });
  });

  it('turns a blank or null title into none, and keeps the nulls that clear a value', () => {
    expect(readValues({ title: ' ', scheduled_at: null, repeat_rule: null })).toEqual({
      values: { title: null, scheduledAt: null, repeatRule: null },
    });
    expect(readValues({ title: null }).values).toEqual({ title: null });
  });

  it('answers the issue of an unknown account', () => {
    expect(readValues({ account_ids: ['inconnu'] })).toEqual({
      issues: [{ field: 'account_ids', code: 'unknown_account' }],
    });
  });

  it.each([[undefined], [null], ['texte'], [[1, 2]]])(
    'refuses a body that is not an object (%s)',
    (body) => {
      expect(readValues(body).issues).toHaveLength(1);
    },
  );

  it('ignores the values of the wrong type', () => {
    expect(readValues({ body: 3, repeat_rule: 'weekly', account_ids: 'x', thread: 'Fil' })).toEqual(
      {
        values: {},
      },
    );
  });

  it('reads the thread without its blank messages, nor the values that are not texts', () => {
    expect(readValues({ thread: ['Réponse 1', ' ', 2, null, 'Réponse 2'] })).toEqual({
      values: { thread: ['Réponse 1', 'Réponse 2'] },
    });
    expect(readValues({ thread: [] })).toEqual({ values: { thread: [] } });
    expect(readValues({ thread: null })).toEqual({ values: {} });
  });

  it('reads the media in their order, each once', () => {
    expect(readValues({ media_ids: [OVEN_ID, LAMP_ID, OVEN_ID] })).toEqual({
      values: { mediaIds: [OVEN_ID, LAMP_ID] },
    });
    expect(readValues({ media_ids: [] })).toEqual({ values: { mediaIds: [] } });
    expect(readValues({ media_ids: null })).toEqual({ values: {} });
  });

  it.each([[['inconnu']], [[LAMP_ID, 42]], [[null]]])(
    'answers the issue of a media that is not one of Maison Lumen (%j)',
    (mediaIds) => {
      expect(readValues({ media_ids: mediaIds })).toEqual({
        issues: [{ field: 'media_ids', code: 'unknown_media' }],
      });
    },
  );
});

describe('applyMockPostValues', () => {
  const draft = newMockPost({
    id: 'draft',
    workspaceId: MOCK_WORKSPACE_ID,
    author: CAMILLE,
    values: { title: 'Live', body: 'Texte', networks: ['x'], repeatRule: 'daily' },
    now: NOW,
  });

  it('changes the values given and dates the change', () => {
    const changed = applyMockPostValues({ post: draft, values: { body: 'Nouveau' }, now: NOW + 1 });

    expect(changed).toMatchObject({
      title: 'Live',
      body: 'Nouveau',
      networks: ['x'],
      repeatRule: 'daily',
      changedAt: NOW + 1,
      createdAt: NOW,
    });
    expect(draft.body).toBe('Texte');
  });

  it('clears the title, the date and the repetition, but keeps a null body or null accounts', () => {
    const changed = applyMockPostValues({
      post: draft,
      values: { title: null, scheduledAt: null, repeatRule: null, body: null, networks: null },
      now: NOW,
    });

    expect(changed).toMatchObject({
      title: null,
      scheduledAt: null,
      repeatRule: null,
      body: 'Texte',
      networks: ['x'],
    });
  });

  it('replaces the thread, keeps it when null, and removes it with an empty list', () => {
    const threaded = applyMockPostValues({
      post: draft,
      values: { thread: ['Réponse 1'] },
      now: NOW,
    });

    expect(threaded.thread).toEqual(['Réponse 1']);
    expect(
      applyMockPostValues({ post: threaded, values: { thread: null }, now: NOW }).thread,
    ).toEqual(['Réponse 1']);
    expect(
      applyMockPostValues({ post: threaded, values: { thread: [] }, now: NOW }).thread,
    ).toEqual([]);
  });

  it('removes every account with an empty list', () => {
    expect(
      applyMockPostValues({ post: draft, values: { networks: [] }, now: NOW }).networks,
    ).toEqual([]);
  });

  it('replaces the media, keeps them when null, and removes them with an empty list', () => {
    const illustrated = applyMockPostValues({
      post: draft,
      values: { mediaIds: [OVEN_ID, LAMP_ID] },
      now: NOW,
    });

    expect(illustrated.mediaIds).toEqual([OVEN_ID, LAMP_ID]);
    expect(
      applyMockPostValues({ post: illustrated, values: { mediaIds: null }, now: NOW }).mediaIds,
    ).toEqual([OVEN_ID, LAMP_ID]);
    expect(
      applyMockPostValues({ post: illustrated, values: { mediaIds: [] }, now: NOW }).mediaIds,
    ).toEqual([]);
  });
});

describe('newMockPost', () => {
  it('writes an empty draft of the author when the request gives no value', () => {
    expect(
      newMockPost({
        id: 'new',
        workspaceId: MOCK_WORKSPACE_ID,
        author: CAMILLE,
        values: {},
        now: NOW,
      }),
    ).toEqual({
      id: 'new',
      workspaceId: MOCK_WORKSPACE_ID,
      title: null,
      body: '',
      thread: [],
      status: 'draft',
      networks: [],
      author: CAMILLE,
      scheduledAt: null,
      changedAgoMs: 0,
      changedAt: NOW,
      createdAt: NOW,
      repeatRule: null,
    });
  });

  it('keeps the workspace of its author, one created during the session as Maison Lumen', () => {
    const draft = newMockPost({
      id: 'new',
      workspaceId: 'atelier-morel',
      author: { id: 'jade', name: 'Jade Morel' },
      values: { body: 'Premier texte' },
      now: NOW,
    });

    expect(draft).toMatchObject({ workspaceId: 'atelier-morel', body: 'Premier texte' });
    expect(
      applyMockPostValues({ post: draft, values: { title: 'Atelier' }, now: NOW + 1 }),
    ).toMatchObject({ workspaceId: 'atelier-morel', title: 'Atelier' });
  });
});
