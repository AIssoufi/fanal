import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MOCK_SOCIAL_ACCOUNTS } from '../mocks/accounts/constants';
import { mockAuthState } from '../mocks/auth/state';
import { MOCK_POST_SEEDS } from '../mocks/posts/constants';
import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import {
  openGoogleSignUpTestSession,
  openSignUpTestSession,
  openTestSession,
  signInWithMocks,
  TEST_SIGN_UP,
} from '../test/session';
import { connectAccount, disconnectAccount, listAccounts } from './accounts';
import { ApiError } from './ApiError';
import {
  createPost,
  deletePost,
  draftsQueryOptions,
  getPost,
  isMissingPostError,
  listPosts,
  movePost,
  postQueryOptions,
  postsQueryOptions,
  publishPostNow,
  retryPost,
  schedulePost,
  unschedulePost,
  updatePost,
} from './posts';
import { getProblemCode } from './problems';

/** Ids of the drafts of the mocks, the last changed first. */
const DRAFT_IDS = MOCK_POST_SEEDS.filter(({ status }) => status === 'draft').map(({ id }) => id);

/** Id of the scheduled post of the mocks. */
const SCHEDULED_ID = MOCK_POST_SEEDS.find(({ status }) => status === 'scheduled')?.id ?? '';

/**
 * Gives the titles of the posts of a list.
 *
 * @param list Answer of `GET /posts`.
 * @returns Their titles, in their order.
 */
function titlesOf(list: Awaited<ReturnType<typeof listPosts>>): (string | null)[] {
  return list.items.map(({ title }) => title);
}

describe('listPosts', () => {
  it('lists the drafts of the workspace, the last changed first', async () => {
    await signInWithMocks();

    const list = await listPosts({ statuses: ['draft'] });

    expect(list.items.map(({ id }) => id)).toEqual(DRAFT_IDS);
    expect(list.items[0]).toMatchObject({
      title: 'Fil\u00a0: 5 étapes du verre soufflé',
      status: 'draft',
      scheduled_at: '2026-12-08T08:00:00Z',
      author: { name: 'Camille Roux' },
      targets: [{ network: 'x', handle: '@maisonlumen', status: 'pending' }],
    });
    expect(list.items[0]?.thread).toHaveLength(2);
  });

  it('sends the filters to the API, without a blank text', async () => {
    await signInWithMocks();
    let address: URL | undefined;
    server.use(
      http.get(apiUrl('/posts'), ({ request }) => {
        address = new URL(request.url);
        return HttpResponse.json({ items: [] });
      }),
    );

    await listPosts({
      statuses: ['draft', 'changes_requested'],
      network: 'x',
      query: '   ',
      sort: 'scheduled',
    });

    expect(address?.searchParams.getAll('status')).toEqual(['draft', 'changes_requested']);
    expect(address?.searchParams.get('network')).toBe('x');
    expect(address?.searchParams.has('q')).toBe(false);
    expect(address?.searchParams.get('sort')).toBe('scheduled');
  });

  it('sorts by planned date, the drafts without a date last', async () => {
    await signInWithMocks();

    const list = await listPosts({ statuses: ['draft'], sort: 'scheduled' });

    expect(titlesOf(list)).toEqual([
      'Fil\u00a0: 5 étapes du verre soufflé',
      'Live depuis l’atelier',
      'Bonne année 2027',
      'Témoignage client\u00a0: la suspension Opaline',
    ]);
  });

  it.each([
    ['  LIVE ', ['Live depuis l’atelier']],
    ['1 100 °C', ['Fil\u00a0: 5 étapes du verre soufflé']],
    ['citation', ['Témoignage client\u00a0: la suspension Opaline']],
    ['lustre', []],
  ])('searches %j in the titles, the texts and the threads', async (query, titles) => {
    await signInWithMocks();

    const list = await listPosts({ statuses: ['draft'], query });

    expect(titlesOf(list)).toEqual(titles);
  });

  it('keeps the posts of a network, whatever their status', async () => {
    await signInWithMocks();

    const list = await listPosts({ network: 'facebook' });

    expect(list.items.map(({ title, status }) => [title, status])).toEqual([
      ['Nouvelles suspensions', 'pending_review'],
      ['Coulisses de l’atelier', 'published'],
      ['Idées cadeaux de Noël', 'scheduled'],
      ['Dernier week-end avant Noël', 'scheduled'],
      ['Horaires des fêtes', 'scheduled'],
      ['Bonne année 2027', 'draft'],
      ['Ouverture du week-end', 'scheduled'],
      ['Ouverture du week-end', 'failed'],
    ]);
  });

  it('throws the server error of the API', async () => {
    await signInWithMocks();
    server.use(http.get(apiUrl('/posts'), () => new HttpResponse(null, { status: 503 })));

    await expect(listPosts()).rejects.toMatchObject({ status: 503 });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    await signInWithMocks();
    server.use(http.get(apiUrl('/posts'), () => HttpResponse.error()));

    await expect(listPosts()).rejects.toBeInstanceOf(TypeError);
  });
});

describe('postsQueryOptions', () => {
  it('caches each list by its filters', () => {
    const drafts = postsQueryOptions({ statuses: ['draft'], sort: 'updated' });
    const byDate = postsQueryOptions({ statuses: ['draft'], sort: 'scheduled' });

    expect(drafts.queryKey).toEqual(['posts', { statuses: ['draft'], sort: 'updated' }]);
    expect(drafts.queryKey).not.toEqual(byDate.queryKey);
    expect(postsQueryOptions().queryKey).toEqual(['posts', {}]);
  });
});

describe('draftsQueryOptions', () => {
  it('lists the drafts and the posts sent back, the last changed first, under the key of the sidebar', () => {
    expect(draftsQueryOptions().queryKey).toEqual([
      'posts',
      { statuses: ['draft', 'changes_requested'], sort: 'updated' },
    ]);
    expect(draftsQueryOptions({ query: '   ' }).queryKey).toEqual(draftsQueryOptions().queryKey);
  });

  it('searches the trimmed text in the order asked', () => {
    expect(draftsQueryOptions({ query: ' live ', sort: 'scheduled' }).queryKey).toEqual([
      'posts',
      { statuses: ['draft', 'changes_requested'], sort: 'scheduled', query: 'live' },
    ]);
  });
});

describe('deletePost', () => {
  it('deletes a draft, which the list no longer holds', async () => {
    await signInWithMocks();
    const [firstId] = DRAFT_IDS;

    await deletePost(firstId ?? '');

    const list = await listPosts({ statuses: ['draft'] });
    expect(list.items.map(({ id }) => id)).toEqual(DRAFT_IDS.slice(1));
  });

  it('answers 404 for a post already deleted or unknown', async () => {
    await signInWithMocks();
    const [firstId = ''] = DRAFT_IDS;
    await deletePost(firstId);

    const error = await deletePost(firstId).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(getProblemCode(error as ApiError)).toBe('post-not-found');
    await expect(deletePost('not-a-post')).rejects.toMatchObject({ status: 404 });
  });

  it('answers 409 for a post that left the drafts', async () => {
    await signInWithMocks();

    const error = await deletePost(SCHEDULED_ID).catch((caught: unknown) => caught);

    expect(error).toMatchObject({ status: 409 });
    expect(getProblemCode(error as ApiError)).toBe('post-not-editable');
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    await signInWithMocks();
    server.use(http.delete(apiUrl('/posts/{post_id}'), () => HttpResponse.error()));

    await expect(deletePost(DRAFT_IDS[0] ?? '')).rejects.toBeInstanceOf(TypeError);
  });
});

/** Plays a viewer of Maison Lumen: the account of the mocks loses its right to write. */
function becomeViewer(): void {
  const [account] = mockAuthState.accounts;
  if (account) {
    account.workspace = { ...account.workspace, role: 'viewer' };
  }
}

describe('getPost', () => {
  it('reads a post of the workspace with its thread', async () => {
    openTestSession();

    const post = await getPost(DRAFT_IDS[0] ?? '');

    expect(post).toMatchObject({
      title: 'Fil\u00a0: 5 étapes du verre soufflé',
      repeat_rule: null,
    });
    expect(post.thread).toHaveLength(2);
  });

  it('answers 404 for an unknown or deleted post', async () => {
    openTestSession();
    await deletePost(DRAFT_IDS[0] ?? '');

    await expect(getPost(DRAFT_IDS[0] ?? '')).rejects.toMatchObject({ status: 404 });
    await expect(getPost('inconnu')).rejects.toMatchObject({ status: 404 });
  });
});

describe('isMissingPostError', () => {
  it.each([
    [404, true],
    [422, true],
    [400, false],
    [403, false],
    [421, false],
    [423, false],
    [500, false],
  ])('reads a status %i as a missing post: %s', (status, expected) => {
    expect(isMissingPostError(new ApiError({ status }))).toBe(expected);
  });

  it.each([
    ['a lost connection', new TypeError('Failed to fetch')],
    ['an error without status', new Error('404')],
    ['a status alone', { status: 404 }],
    ['nothing', undefined],
    ['null', null],
  ])('reads %s as no missing post', (_label, error) => {
    expect(isMissingPostError(error)).toBe(false);
  });
});

describe('postQueryOptions', () => {
  it('caches a post under the key of the posts', () => {
    expect(postQueryOptions('post-1').queryKey).toEqual(['posts', 'item', 'post-1']);
  });
});

describe('createPost', () => {
  it('saves a draft that the list and the reading then give', async () => {
    openTestSession();

    const created = await createPost({
      body: 'Nos suspensions arrivent jeudi.',
      account_ids: [MOCK_SOCIAL_ACCOUNTS.x, MOCK_SOCIAL_ACCOUNTS.facebook],
    });

    expect(created).toMatchObject({
      status: 'draft',
      title: null,
      author: { name: 'Camille Roux' },
      targets: [{ network: 'facebook' }, { network: 'x' }],
    });
    await expect(getPost(created.id)).resolves.toEqual(created);
    const drafts = await listPosts({ statuses: ['draft'] });
    expect(drafts.items[0]?.id).toBe(created.id);
  });

  it('answers 422 for an account of another workspace', async () => {
    openTestSession();

    const error = await createPost({ body: '', account_ids: ['inconnu'] }).catch(
      (caught: unknown) => caught,
    );

    expect(error).toMatchObject({ status: 422 });
    expect(getProblemCode(error as ApiError)).toBe('invalid-request');
  });

  it('answers 403 to a viewer', async () => {
    openTestSession();
    becomeViewer();

    await expect(createPost({ body: 'Non.' })).rejects.toMatchObject({ status: 403 });
  });
});

describe('posts of a workspace created during the session', () => {
  it('reads the draft that the autosave writes after a sign-up with Google', async () => {
    await openGoogleSignUpTestSession();

    const created = await createPost({ body: 'Premier texte de l’atelier' });
    const changed = await updatePost({
      postId: created.id,
      changes: { body: 'Premier texte de l’atelier, repris.' },
    });

    expect(created).toMatchObject({
      status: 'draft',
      author: { name: 'Jade Morel' },
      targets: [],
    });
    await expect(getPost(created.id)).resolves.toEqual(changed);
    const drafts = await listPosts({ statuses: ['draft'] });
    expect(drafts.items.map(({ id }) => id)).toEqual([created.id]);
  });

  it('keeps the drafts of each workspace apart', async () => {
    await openGoogleSignUpTestSession();
    const created = await createPost({ body: 'Premier texte de l’atelier' });

    await expect(getPost(DRAFT_IDS[0] ?? '')).rejects.toMatchObject({ status: 404 });

    await signInWithMocks();
    await expect(getPost(created.id)).rejects.toMatchObject({ status: 404 });
    const drafts = await listPosts({ statuses: ['draft'] });
    expect(drafts.items.map(({ id }) => id)).toEqual(DRAFT_IDS);
  });

  it('deletes a draft of a workspace created during the session', async () => {
    await openGoogleSignUpTestSession();
    const created = await createPost({ body: 'À jeter' });

    await deletePost(created.id);

    await expect(getPost(created.id)).rejects.toMatchObject({ status: 404 });
    await expect(listPosts({ statuses: ['draft'] })).resolves.toEqual({ items: [] });
  });
});

describe('accounts of a workspace created during the session', () => {
  /** Planned date of the posts of these tests, ahead of the time the tests run. */
  const PLANNED_AT = '2030-12-10T08:30:00.000Z';

  /**
   * Signs Inès Morel up for Atelier Morel, then connects its Facebook page and its X account
   * through the Simulator, as the accounts page does.
   *
   * @returns The accounts of the new workspace, Facebook first.
   */
  async function signUpWithAccounts() {
    await openSignUpTestSession();
    await connectAccount('facebook');
    await connectAccount('x');
    const { items } = await listAccounts();
    const [facebook, x] = items;
    if (!facebook || !x) {
      throw new Error('The Simulator connected no account.');
    }
    return { facebook, x };
  }

  /**
   * Reads the issues of a 422 answered by the API.
   *
   * @param error Error thrown by a call.
   * @returns The issues of its problem, or `undefined` for another error.
   */
  function issuesOf(error: unknown) {
    return error instanceof ApiError ? error.problem?.errors : undefined;
  }

  it('schedules a post on the account that a sign-up connected through the Simulator', async () => {
    const { facebook } = await signUpWithAccounts();

    const created = await createPost({
      body: 'L’atelier ouvre ses portes samedi.',
      account_ids: [facebook.id],
      scheduled_at: PLANNED_AT,
    });
    const scheduled = await schedulePost(created.id);

    expect(created.targets).toEqual([
      expect.objectContaining({
        account_id: facebook.id,
        network: 'facebook',
        display_name: 'Atelier Morel',
        handle: '@ateliermorel',
        status: 'pending',
      }),
    ]);
    expect(scheduled).toMatchObject({
      status: 'scheduled',
      scheduled_at: PLANNED_AT,
      author: { name: TEST_SIGN_UP.name },
      targets: [{ account_id: facebook.id, display_name: 'Atelier Morel' }],
    });
    await expect(getPost(created.id)).resolves.toEqual(scheduled);
    const planned = await listPosts({ statuses: ['scheduled'] });
    expect(planned.items.map(({ id }) => id)).toEqual([created.id]);
  });

  it('changes the accounts of a draft, then publishes it now', async () => {
    const { facebook, x } = await signUpWithAccounts();
    const created = await createPost({ body: 'Visite de l’atelier en direct.' });

    const changed = await updatePost({
      postId: created.id,
      changes: { account_ids: [x.id, facebook.id] },
    });
    const published = await publishPostNow(created.id);

    expect(changed.targets.map(({ account_id: accountId }) => accountId)).toEqual([
      facebook.id,
      x.id,
    ]);
    expect(published).toMatchObject({
      status: 'scheduled',
      targets: [{ handle: '@ateliermorel' }, { handle: '@ateliermorel' }],
    });
  });

  it.each([
    ['an account of Maison Lumen', MOCK_SOCIAL_ACCOUNTS.facebook],
    ['an unknown account', '7a1b2c3d-0009-4e5f-8a6b-1c2d3e4f5a60'],
    ['an empty id', ''],
  ])('answers 422 unknown_account for %s', async (_case, accountId) => {
    const { facebook } = await signUpWithAccounts();
    const created = await createPost({ body: 'Brouillon.', account_ids: [facebook.id] });

    const creating = await createPost({ body: '', account_ids: [accountId] }).catch(
      (caught: unknown) => caught,
    );
    const updating = await updatePost({
      postId: created.id,
      changes: { account_ids: [facebook.id, accountId] },
    }).catch((caught: unknown) => caught);

    const unknownAccount = [{ field: 'account_ids', code: 'unknown_account' }];
    expect(issuesOf(creating)).toEqual(unknownAccount);
    expect(issuesOf(updating)).toEqual(unknownAccount);
    await expect(getPost(created.id)).resolves.toMatchObject({
      targets: [{ account_id: facebook.id }],
    });
  });

  it('answers 422 unknown_account for an account the workspace disconnected', async () => {
    const { facebook, x } = await signUpWithAccounts();
    const created = await createPost({ body: 'Brouillon.', account_ids: [facebook.id, x.id] });

    await disconnectAccount(x.id);
    const error = await createPost({ body: '', account_ids: [x.id] }).catch(
      (caught: unknown) => caught,
    );

    expect(issuesOf(error)).toEqual([{ field: 'account_ids', code: 'unknown_account' }]);
    await expect(getPost(created.id)).resolves.toMatchObject({
      targets: [{ account_id: facebook.id }],
    });
  });

  it('keeps the accounts of Atelier Morel out of the posts of Maison Lumen', async () => {
    const { facebook } = await signUpWithAccounts();

    await signInWithMocks();
    const error = await createPost({ body: '', account_ids: [facebook.id] }).catch(
      (caught: unknown) => caught,
    );

    expect(issuesOf(error)).toEqual([{ field: 'account_ids', code: 'unknown_account' }]);
  });
});

describe('updatePost', () => {
  it('changes the values given and keeps the others', async () => {
    openTestSession();
    const draftId = DRAFT_IDS[1] ?? '';

    const changed = await updatePost({
      postId: draftId,
      changes: { body: 'Repris.', account_ids: [MOCK_SOCIAL_ACCOUNTS.linkedin] },
    });

    expect(changed).toMatchObject({
      title: 'Live depuis l’atelier',
      body: 'Repris.',
      targets: [{ network: 'linkedin', handle: 'Page entreprise' }],
    });
    await expect(getPost(draftId)).resolves.toMatchObject({ body: 'Repris.' });
  });

  it('answers 409 for a post that left the drafts, and 404 for an unknown one', async () => {
    openTestSession();

    await expect(updatePost({ postId: SCHEDULED_ID, changes: {} })).rejects.toMatchObject({
      status: 409,
    });
    await expect(updatePost({ postId: 'inconnu', changes: {} })).rejects.toMatchObject({
      status: 404,
    });
  });

  it('answers 403 to a viewer', async () => {
    openTestSession();
    becomeViewer();

    await expect(
      updatePost({ postId: DRAFT_IDS[0] ?? '', changes: { body: 'Non.' } }),
    ).rejects.toMatchObject({ status: 403 });
  });
});

describe('schedulePost and publishPostNow', () => {
  /** Time of the tests, before the planned dates of the drafts of the mocks. */
  const NOW = new Date('2026-12-04T09:00:00Z');

  /** Id of the draft "Live depuis l’atelier", planned on 17 December at 17 h 30 in Paris. */
  const LIVE_ID = DRAFT_IDS[1] ?? '';

  afterEach(() => {
    vi.useRealTimers();
  });

  it('schedules a draft for its planned date', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();

    const post = await schedulePost(LIVE_ID);

    expect(post).toMatchObject({ status: 'scheduled', scheduled_at: '2026-12-17T16:30:00Z' });
    await expect(getPost(LIVE_ID)).resolves.toMatchObject({ status: 'scheduled' });
  });

  it('publishes a draft now', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();

    const post = await publishPostNow(LIVE_ID);

    expect(post).toMatchObject({ status: 'scheduled', scheduled_at: NOW.toISOString() });
  });

  it('answers 422 with each missing value', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();
    await updatePost({
      postId: LIVE_ID,
      changes: { body: ' ', account_ids: [], scheduled_at: null },
    });

    const error = await schedulePost(LIVE_ID).catch((caught: unknown) => caught);

    expect(error).toMatchObject({ status: 422 });
    expect(error instanceof ApiError ? error.problem?.errors : undefined).toEqual([
      { field: 'body', code: 'no_text' },
      { field: 'account_ids', code: 'no_account' },
      { field: 'scheduled_at', code: 'no_date' },
    ]);
  });

  it('answers 409 for a post out of the drafts, 404 for an unknown one, 403 to a viewer', async () => {
    openTestSession();

    await expect(schedulePost(SCHEDULED_ID)).rejects.toMatchObject({ status: 409 });
    await expect(publishPostNow('inconnu')).rejects.toMatchObject({ status: 404 });
    becomeViewer();
    await expect(publishPostNow(LIVE_ID)).rejects.toMatchObject({ status: 403 });
  });
});

describe('unschedulePost', () => {
  it('takes the scheduled post back to the drafts, with its date', async () => {
    openTestSession();

    const post = await unschedulePost(SCHEDULED_ID);

    expect(post).toMatchObject({ status: 'draft', scheduled_at: '2026-12-05T09:00:00Z' });
    await expect(getPost(SCHEDULED_ID)).resolves.toMatchObject({ status: 'draft' });
  });

  it('answers 409 for a draft, 404 for an unknown post, 403 to a viewer', async () => {
    openTestSession();

    await expect(unschedulePost(DRAFT_IDS[0] ?? '')).rejects.toMatchObject({ status: 409 });
    await expect(unschedulePost('inconnu')).rejects.toMatchObject({ status: 404 });
    becomeViewer();
    await expect(unschedulePost(SCHEDULED_ID)).rejects.toMatchObject({ status: 403 });
  });
});

describe('retryPost', () => {
  /** Id of the post "Ouverture du week-end" of the mocks that failed on X. */
  const FAILED_ID = MOCK_POST_SEEDS.find(({ status }) => status === 'failed')?.id ?? '';

  it('sends the failed post again on its failed accounts only', async () => {
    openTestSession();

    const post = await retryPost(FAILED_ID);

    expect(post.status).toBe('published');
    expect(
      post.targets.map(({ network, status, attempts }) => [network, status, attempts]),
    ).toEqual([
      ['facebook', 'published', 1],
      ['x', 'published', 1],
    ]);
    expect(post.targets[0]?.published_at).toBe('2026-12-05T09:00:00Z');
  });

  it('answers 409 for a post that has not failed, 404 for an unknown one, 403 to a viewer', async () => {
    openTestSession();

    await expect(retryPost(SCHEDULED_ID)).rejects.toMatchObject({ status: 409 });
    await expect(retryPost('inconnu')).rejects.toMatchObject({ status: 404 });
    becomeViewer();
    await expect(retryPost(FAILED_ID)).rejects.toMatchObject({ status: 403 });
  });
});

describe('movePost', () => {
  /** Date of « Portrait de verrier » in the mocks, then the one of the move. */
  const SEEN = MOCK_POST_SEEDS.find(({ id }) => id === SCHEDULED_ID)?.scheduledAt ?? null;
  const NEW_DATE = '2026-12-06T11:00:00.000Z';

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sends the new date and the date seen, and gives the post at its new date', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-03T08:00:00Z') });
    openTestSession();
    const sent: unknown[] = [];
    server.use(
      http.post(apiUrl('/posts/{post_id}/move'), async ({ request }) => {
        sent.push(await request.clone().json());
        return undefined;
      }),
    );

    const moved = await movePost({
      postId: SCHEDULED_ID,
      scheduledAt: NEW_DATE,
      seenScheduledAt: SEEN,
    });

    expect(sent).toEqual([{ scheduled_at: NEW_DATE, seen_scheduled_at: SEEN }]);
    expect(moved).toMatchObject({ id: SCHEDULED_ID, scheduled_at: NEW_DATE, status: 'scheduled' });
  });

  it('refuses a post that has another date than the one seen', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-03T08:00:00Z') });
    openTestSession();

    const error: unknown = await movePost({
      postId: SCHEDULED_ID,
      scheduledAt: NEW_DATE,
      seenScheduledAt: '2026-12-04T11:00:00Z',
    }).catch((reason: unknown) => reason);

    expect(error instanceof ApiError && getProblemCode(error)).toBe('post-changed');
  });
});
