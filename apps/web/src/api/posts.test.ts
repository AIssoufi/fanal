import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { MOCK_POST_SEEDS } from '../mocks/posts/constants';
import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import { signInWithMocks } from '../test/session';
import { ApiError } from './ApiError';
import { deletePost, draftsQueryOptions, listPosts, postsQueryOptions } from './posts';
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
      title: 'Fil : 5 étapes du verre soufflé',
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
      'Fil : 5 étapes du verre soufflé',
      'Live depuis l’atelier',
      'Bonne année 2027',
      'Témoignage client : la suspension Opaline',
    ]);
  });

  it.each([
    ['  LIVE ', ['Live depuis l’atelier']],
    ['1 100 °C', ['Fil : 5 étapes du verre soufflé']],
    ['citation', ['Témoignage client : la suspension Opaline']],
    ['lustre', []],
  ])('searches %j in the titles, the texts and the threads', async (query, titles) => {
    await signInWithMocks();

    const list = await listPosts({ statuses: ['draft'], query });

    expect(titlesOf(list)).toEqual(titles);
  });

  it('keeps the posts of a network, whatever their status', async () => {
    await signInWithMocks();

    const list = await listPosts({ network: 'facebook' });

    expect(titlesOf(list)).toEqual(['Bonne année 2027', 'Ouverture du week-end']);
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
  it('lists the drafts, the last changed first, under the key of the sidebar', () => {
    expect(draftsQueryOptions().queryKey).toEqual([
      'posts',
      { statuses: ['draft'], sort: 'updated' },
    ]);
    expect(draftsQueryOptions({ query: '   ' }).queryKey).toEqual(draftsQueryOptions().queryKey);
  });

  it('searches the trimmed text in the order asked', () => {
    expect(draftsQueryOptions({ query: ' live ', sort: 'scheduled' }).queryKey).toEqual([
      'posts',
      { statuses: ['draft'], sort: 'scheduled', query: 'live' },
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
