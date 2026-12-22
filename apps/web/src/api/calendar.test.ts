import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { createTestQueryClient } from '../test/query';
import { signInWithMocks } from '../test/session';
import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import { calendarQueryOptions, listCalendar, placeInCalendars } from './calendar';
import { CALENDAR_QUERY_KEY, POSTS_QUERY_KEY } from './constants';

/** Grid of December 2026 in Paris, from Monday 30 November to Monday 4 January at midnight. */
const DECEMBER = { from: '2026-11-29T23:00:00Z', to: '2027-01-03T23:00:00Z' };

/**
 * Gives the titles and dates of a list of posts, in their order.
 *
 * @param list Answer of the API.
 * @returns Each post as its title and its planned date.
 */
function entriesOf(
  list: Awaited<ReturnType<typeof listCalendar>>,
): [string | null, string | null][] {
  return list.items.map(({ title, scheduled_at }) => [title, scheduled_at]);
}

describe('listCalendar', () => {
  it('lists the posts of the period, the earliest first, without the drafts without a date', async () => {
    await signInWithMocks();

    const list = await listCalendar(DECEMBER);

    expect(entriesOf(list)).toEqual([
      ['Coulisses de l’atelier', '2026-12-01T08:30:00Z'],
      ['Portrait de verrier', '2026-12-03T11:00:00Z'],
      ['Soufflage en direct', '2026-12-03T17:00:00Z'],
      ['Ouverture du week-end', '2026-12-05T09:00:00Z'],
      ['Ouverture du week-end', '2026-12-05T09:00:00Z'],
      ['Fil\u00a0: 5 étapes du verre soufflé', '2026-12-08T08:00:00Z'],
      ['Nouvelles suspensions', '2026-12-10T08:30:00Z'],
      ['Montage d’une suspension', '2026-12-12T13:00:00Z'],
      ['Idées cadeaux de Noël', '2026-12-15T10:00:00Z'],
      ['Live depuis l’atelier', '2026-12-17T16:30:00Z'],
      ['Dernier week-end avant Noël', '2026-12-19T09:00:00Z'],
      ['Horaires des fêtes', '2026-12-23T08:00:00Z'],
      ['Bonne année 2027', '2026-12-31T15:00:00Z'],
    ]);
  });

  it('keeps the posts of one of the networks asked', async () => {
    await signInWithMocks();

    const list = await listCalendar({ ...DECEMBER, networks: ['youtube', 'linkedin'] });

    expect(entriesOf(list).map(([title]) => title)).toEqual([
      'Coulisses de l’atelier',
      'Portrait de verrier',
      'Nouvelles suspensions',
      'Montage d’une suspension',
      'Idées cadeaux de Noël',
      'Live depuis l’atelier',
      'Horaires des fêtes',
      'Bonne année 2027',
    ]);
  });

  it('includes the start of the period and excludes its end', async () => {
    await signInWithMocks();

    const fromStart = await listCalendar({
      from: '2026-12-05T09:00:00Z',
      to: '2026-12-08T08:00:00Z',
    });

    expect(entriesOf(fromStart).map(([, scheduledAt]) => scheduledAt)).toEqual([
      '2026-12-05T09:00:00Z',
      '2026-12-05T09:00:00Z',
    ]);
  });

  it('sends the period and every network asked', async () => {
    await signInWithMocks();
    let query: URLSearchParams | undefined;
    server.use(
      http.get(apiUrl('/calendar'), ({ request }) => {
        query = new URL(request.url).searchParams;
        return HttpResponse.json({ items: [] });
      }),
    );

    await listCalendar({ ...DECEMBER, networks: ['facebook', 'x'] });
    expect(query?.get('from')).toBe(DECEMBER.from);
    expect(query?.get('to')).toBe(DECEMBER.to);
    expect(query?.getAll('networks')).toEqual(['facebook', 'x']);

    await listCalendar({ ...DECEMBER, networks: [] });
    expect(query?.has('networks')).toBe(false);
  });

  it.each([
    ['ends before it starts', { from: DECEMBER.to, to: DECEMBER.from }, 'period_order'],
    ['ends as it starts', { from: DECEMBER.from, to: DECEMBER.from }, 'period_order'],
    [
      'lasts more than 62 days',
      { from: '2026-12-01T00:00:00Z', to: '2027-02-01T00:00:01Z' },
      'period_too_long',
    ],
  ])('refuses a period that %s', async (_case, period, code) => {
    await signInWithMocks();

    await expect(listCalendar(period)).rejects.toMatchObject({
      status: 422,
      problem: { errors: [{ field: 'query.to', code }] },
    });
  });

  it('refuses a moment without its offset', async () => {
    await signInWithMocks();

    await expect(
      listCalendar({ from: '2026-12-01T00:00:00', to: DECEMBER.to }),
    ).rejects.toMatchObject({
      status: 422,
      problem: { errors: [{ field: 'query.from', code: 'timezone_aware' }] },
    });
  });

  it('reads 62 days at most', async () => {
    await signInWithMocks();

    const list = await listCalendar({ from: '2026-12-01T00:00:00Z', to: '2027-02-01T00:00:00Z' });

    expect(list.items).toHaveLength(13);
  });

  it('needs a session', async () => {
    await expect(listCalendar(DECEMBER)).rejects.toMatchObject({ status: 401 });
  });
});

describe('calendarQueryOptions', () => {
  it('caches the calendar by its filters, under the key of the posts', () => {
    const filters = { ...DECEMBER, networks: ['x' as const] };

    expect(calendarQueryOptions(filters).queryKey).toEqual([
      POSTS_QUERY_KEY,
      CALENDAR_QUERY_KEY,
      filters,
    ]);
  });
});

describe('placeInCalendars', () => {
  /** Grid of January 2027 in Paris. */
  const JANUARY = { from: '2026-12-27T23:00:00Z', to: '2027-01-31T23:00:00Z' };

  /**
   * Reads the calendars of December, of January and of LinkedIn alone, then moves a post.
   *
   * @param scheduledAt New date of « Idées cadeaux de Noël ».
   * @returns The titles of each calendar after the move, in their order.
   */
  async function moveInCalendars(scheduledAt: string | null) {
    await signInWithMocks();
    const queryClient = createTestQueryClient();
    const options = [DECEMBER, JANUARY, { ...DECEMBER, networks: ['linkedin' as const] }].map(
      (filters) => calendarQueryOptions(filters),
    );
    const [december] = await Promise.all(options.map((option) => queryClient.query(option)));
    const post = december?.items.find(({ title }) => title === 'Idées cadeaux de Noël');
    if (!post) {
      throw new Error('No post to move.');
    }
    const before = options.map((option) => queryClient.getQueryData(option.queryKey));

    placeInCalendars({ queryClient, post: { ...post, scheduled_at: scheduledAt } });

    const after = options.map((option) => queryClient.getQueryData(option.queryKey));
    const titles = after.map((list) => list?.items.map(({ title }) => title) ?? []);
    return { before, after, titles };
  }

  it('moves the post in its order, and leaves the calendars of some networks alone', async () => {
    const { before, after, titles } = await moveInCalendars('2026-12-18T10:00:00Z');

    expect(titles[0]?.slice(8, 11)).toEqual([
      'Live depuis l’atelier',
      'Idées cadeaux de Noël',
      'Dernier week-end avant Noël',
    ]);
    expect(titles[1]).not.toContain('Idées cadeaux de Noël');
    expect(after[2]).toBe(before[2]);
  });

  it('takes the post from a period to another', async () => {
    const { titles } = await moveInCalendars('2027-01-08T10:00:00Z');

    expect(titles[0]).not.toContain('Idées cadeaux de Noël');
    expect(titles[1]).toContain('Idées cadeaux de Noël');
  });

  it('takes a post without a date out of every period', async () => {
    const { titles } = await moveInCalendars(null);

    expect(titles[0]).not.toContain('Idées cadeaux de Noël');
    expect(titles[1]).not.toContain('Idées cadeaux de Noël');
  });

  it('does nothing before any calendar is read', async () => {
    await signInWithMocks();
    const queryClient = createTestQueryClient();
    const [post] = (await listCalendar(DECEMBER)).items;
    if (!post) {
      throw new Error('No post.');
    }

    placeInCalendars({ queryClient, post });

    expect(queryClient.getQueriesData({ queryKey: [POSTS_QUERY_KEY] })).toEqual([]);
  });
});
