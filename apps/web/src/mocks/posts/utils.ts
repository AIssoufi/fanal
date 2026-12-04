import type { PostResponse, PostSort, PostStatus } from '../../api/types';
import {
  EDITABLE_STATUSES,
  MOCK_ACCOUNT_NAMES,
  MOCK_POST_SEEDS,
  MOCK_SOCIAL_ACCOUNTS,
  MOCK_WORKSPACE_ID,
} from './constants';
import type { MockPostSeed, MockPostsState } from './types';

/** Filters of `GET /posts`, read from the address of a request. */
export interface MockPostFilters {
  /** Statuses to keep; every status when empty. */
  statuses: string[];
  /** Network that a post must go out on, or `null` for any. */
  network: string | null;
  /** Text to search, without its surrounding blanks, or an empty text for any. */
  query: string;
  /** Order of the list, `updated` unless `scheduled` is asked. */
  sort: PostSort;
}

/**
 * Reads the filters of `GET /posts` from the address of a request, as the API does.
 *
 * @param url Address of the request.
 * @returns The statuses, network, text and order asked.
 * @example readMockPostFilters(new URL('http://api/posts?status=draft&sort=scheduled'))
 */
export function readMockPostFilters(url: URL): MockPostFilters {
  const params = url.searchParams;
  return {
    statuses: params.getAll('status'),
    network: params.get('network'),
    query: (params.get('q') ?? '').trim(),
    sort: params.get('sort') === 'scheduled' ? 'scheduled' : 'updated',
  };
}

/** Parameters of {@link toMockPost}. */
export interface ToMockPostParams {
  /** Post of the mocks. */
  seed: MockPostSeed;
  /** Time of the request, in milliseconds since 1970, which dates the last change. */
  now: number;
}

/**
 * Builds the post that the API answers from a post of the mocks.
 *
 * @param params The post of the mocks and the time of the request.
 * @returns The post, with its accounts and its dates in UTC.
 */
export function toMockPost({ seed, now }: ToMockPostParams): PostResponse {
  const changedAt = new Date(now - seed.changedAgoMs).toISOString();
  return {
    id: seed.id,
    title: seed.title,
    body: seed.body,
    status: seed.status,
    scheduled_at: seed.scheduledAt,
    repeat_rule: null,
    author: { ...seed.author },
    thread: [...seed.thread],
    targets: seed.networks.map((network) => ({
      account_id: MOCK_SOCIAL_ACCOUNTS[network],
      network,
      ...MOCK_ACCOUNT_NAMES,
      status: 'pending' as const,
    })),
    created_at: changedAt,
    updated_at: changedAt,
  };
}

/**
 * Tells whether a post holds a text in its title, its body or a message of its thread, whatever
 * the case, as the search of the API does.
 *
 * @param post Post of the mocks.
 * @param query Text to search, not empty.
 * @returns Whether one of its texts holds it.
 */
function holdsQuery(post: MockPostSeed, query: string): boolean {
  const searched = query.toLocaleLowerCase();
  const texts = [post.title ?? '', post.body, ...post.thread];
  return texts.some((text) => text.toLocaleLowerCase().includes(searched));
}

/** Parameters of {@link keepsMockPost}. */
export interface KeepsMockPostParams {
  /** Post of the mocks. */
  post: MockPostSeed;
  /** Filters of the request. */
  filters: MockPostFilters;
}

/**
 * Tells whether the filters of a request keep a post of the mocks.
 *
 * @param params The post and the filters.
 * @returns Whether the post is in the list.
 */
export function keepsMockPost({ post, filters }: KeepsMockPostParams): boolean {
  const hasStatusAsked = filters.statuses.length === 0 || filters.statuses.includes(post.status);
  const isOnNetwork =
    filters.network === null || post.networks.some((network) => network === filters.network);
  const holdsText = filters.query === '' || holdsQuery(post, filters.query);
  return hasStatusAsked && isOnNetwork && holdsText;
}

/**
 * Compares two posts by planned date, the earliest first and the posts without a date last.
 *
 * @param first One post.
 * @param second Another post.
 * @returns A negative number when `first` comes first, a positive one otherwise, 0 for a tie.
 */
function compareScheduledAt(first: MockPostSeed, second: MockPostSeed): number {
  if (first.scheduledAt === second.scheduledAt) {
    return 0;
  }
  if (first.scheduledAt === null) {
    return 1;
  }
  if (second.scheduledAt === null) {
    return -1;
  }
  return first.scheduledAt < second.scheduledAt ? -1 : 1;
}

/** Parameters of {@link listMockPosts}. */
export interface ListMockPostsParams {
  /** State of the mocks, which knows the deleted posts. */
  state: MockPostsState;
  /** Workspace of the caller: only Maison Lumen holds posts in the mocks. */
  workspaceId: string;
  /** Filters of the request. */
  filters: MockPostFilters;
  /** Time of the request, in milliseconds since 1970. */
  now: number;
}

/**
 * Lists the posts of a workspace that the filters keep, in the order asked, as the API does: the
 * last changed first, or the earliest planned date first, then the last changed.
 *
 * @param params The state, the workspace, the filters and the time.
 * @returns The answer of `GET /posts`.
 */
export function listMockPosts({ state, workspaceId, filters, now }: ListMockPostsParams) {
  const isDemoWorkspace = workspaceId === MOCK_WORKSPACE_ID;
  if (!isDemoWorkspace) {
    return { items: [] };
  }
  const kept = MOCK_POST_SEEDS.filter(
    (post) => !state.deletedIds.has(post.id) && keepsMockPost({ post, filters }),
  ).sort((first, second) => first.changedAgoMs - second.changedAgoMs);
  if (filters.sort === 'scheduled') {
    kept.sort(compareScheduledAt);
  }
  return { items: kept.map((seed) => toMockPost({ seed, now })) };
}

/** Parameters of {@link findMockPost}. */
export interface FindMockPostParams {
  /** State of the mocks, which knows the deleted posts. */
  state: MockPostsState;
  /** Workspace of the caller. */
  workspaceId: string;
  /** Id of the post. */
  postId: string | readonly string[] | undefined;
}

/**
 * Finds a post of the workspace that is not deleted.
 *
 * @param params The state, the workspace and the id.
 * @returns The post of the mocks, or `undefined`, as the API answers 404.
 */
export function findMockPost({
  state,
  workspaceId,
  postId,
}: FindMockPostParams): MockPostSeed | undefined {
  const isDemoWorkspace = workspaceId === MOCK_WORKSPACE_ID;
  if (!isDemoWorkspace || typeof postId !== 'string' || state.deletedIds.has(postId)) {
    return undefined;
  }
  return MOCK_POST_SEEDS.find(({ id }) => id === postId);
}

/**
 * Tells whether a post may still be deleted, as the API tells it from its status.
 *
 * @param status Status of the post.
 * @returns Whether it is a draft or a post sent back by a review.
 */
export function isEditableStatus(status: PostStatus): boolean {
  return EDITABLE_STATUSES.includes(status);
}
