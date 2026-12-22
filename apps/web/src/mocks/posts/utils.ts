import type {
  PostMoveResponse,
  PostResponse,
  PostSort,
  PostStatus,
  PostTargetResponse,
  SessionResponse,
} from '../../api/types';
import { isReviewRequired } from '../../hooks/useRequiresReview/utils';
import { findMockNetworkAccount, listMockPostAccounts } from '../accounts/postAccounts';
import { mockAccountsState } from '../accounts/state';
import { mockMediaState } from '../media/state';
import { findMockMedia } from '../media/utils';
import {
  EDITABLE_STATUSES,
  MOCK_POST_SEEDS,
  MOCK_UNTRIED_TARGET,
  MOCK_WORKSPACE_ID,
  UNSCHEDULABLE_STATUSES,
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
  /**
   * Workspace of the caller, as their session gives it, whose role decides whether they may move
   * the post; an admin, the role of the demo account, by default.
   */
  caller?: SessionResponse['workspace'];
}

/**
 * Builds the accounts of a post that the API answers, from the accounts of its workspace in the
 * mocks of the accounts: the five of Maison Lumen, or those that the Simulator connected to a
 * workspace created during the session, with their name in Fanal. A network on which the
 * workspace never had an account gives none.
 *
 * @param seed Post of the mocks.
 * @returns Its accounts, in the order of its networks, with how the publishing went on each.
 */
function toMockTargets(seed: MockPostSeed): PostTargetResponse[] {
  const workspaceId = getMockPostWorkspaceId(seed);
  return seed.networks.flatMap((network) => {
    const account = findMockNetworkAccount({ state: mockAccountsState, workspaceId, network });
    if (!account) {
      return [];
    }
    return [
      {
        account_id: account.id,
        network,
        display_name: account.display_name,
        handle: account.handle,
        ...(seed.targets?.[network] ?? MOCK_UNTRIED_TARGET),
      },
    ];
  });
}

/**
 * Tells whether a post of the mocks may move to another date, by the rule of the API: never for a
 * viewer nor once it is out, being sent or failed; for admins only while it waits for a review;
 * and, once scheduled, not for an editor whose post a review covers.
 *
 * @param params The post of the mocks, the time of the request and the workspace of the caller.
 * @returns Whether it may move and, if not, why.
 */
export function toMockMove({ seed, now, caller }: ToMockPostParams): PostMoveResponse {
  if (caller?.role === 'viewer') {
    return { allowed: false, reason: 'role_not_allowed' };
  }
  if (seed.status === 'published' || seed.status === 'failed') {
    return { allowed: false, reason: seed.status };
  }
  const isDateReached = seed.scheduledAt !== null && Date.parse(seed.scheduledAt) <= now;
  const isBeingSent = seed.status === 'scheduled' && isDateReached;
  if (isBeingSent) {
    return { allowed: false, reason: 'being_sent' };
  }
  const isEditor = caller?.role === 'editor';
  if (isEditor && seed.status === 'pending_review') {
    return { allowed: false, reason: 'admin_only' };
  }
  if (isEditor && seed.status === 'scheduled' && isReviewed({ seed, caller })) {
    return { allowed: false, reason: 'review_required' };
  }
  return { allowed: true, reason: null };
}

/** Parameters of {@link isReviewed}. */
interface IsReviewedParams {
  /** Post of the mocks. */
  seed: MockPostSeed;
  /** Workspace of the member. */
  caller: SessionResponse['workspace'];
}

/**
 * Tells whether a review covers the posts of a member on the accounts of a post.
 *
 * @param params The post and the workspace of the member.
 * @returns Whether the member, or one of the accounts, goes through a review.
 */
function isReviewed({ seed, caller }: IsReviewedParams): boolean {
  const accounts = listMockPostAccounts({
    state: mockAccountsState,
    workspaceId: caller.id,
    networks: seed.networks,
  });
  return isReviewRequired({
    role: caller.role,
    requiresReview: caller.requires_review,
    accounts,
  });
}

/**
 * Builds the post that the API answers from a post of the mocks.
 *
 * @param params The post of the mocks and the time of the request.
 * @returns The post, with the accounts of its workspace, its media as the library of the mocks
 * gives them, and its dates in UTC.
 */
export function toMockPost({ seed, now, caller }: ToMockPostParams): PostResponse {
  const changedAt = getMockChangedAt({ seed, now });
  return {
    id: seed.id,
    title: seed.title,
    body: seed.body,
    status: seed.status,
    scheduled_at: seed.scheduledAt,
    repeat_rule: seed.repeatRule ?? null,
    author: { ...seed.author },
    thread: [...seed.thread],
    targets: toMockTargets(seed),
    media: (seed.mediaIds ?? []).flatMap((mediaId) => {
      const media = findMockMedia({ mediaId, state: mockMediaState });
      return media ? [media] : [];
    }),
    move: toMockMove({ seed, now, caller }),
    created_at: new Date(seed.createdAt ?? changedAt).toISOString(),
    updated_at: new Date(changedAt).toISOString(),
  };
}

/**
 * Dates a change of a post of the mocks from the time of the request. The post keeps the time of
 * its creation, which a post without one counts back from its age, so that its history does not
 * move its draft to the time of the change.
 *
 * @param params The post of the mocks and the time of the request.
 * @returns The post, changed at the time of the request.
 * @example stampMockChange({ seed: post, now: Date.now() })
 */
export function stampMockChange({ seed, now }: ToMockPostParams): MockPostSeed {
  const createdAt = seed.createdAt ?? getMockChangedAt({ seed, now });
  return { ...seed, createdAt, changedAt: now };
}

/**
 * Gives the time of the last change of a post of the mocks: its own once a request changed it,
 * otherwise its age counted back from the time of the request.
 *
 * @param params The post of the mocks and the time of the request.
 * @returns The time of its last change, in milliseconds since 1970.
 */
export function getMockChangedAt({ seed, now }: ToMockPostParams): number {
  return seed.changedAt ?? now - seed.changedAgoMs;
}

/**
 * Gives the posts of the mocks as they stand: the seeds, replaced by their saved version once a
 * request changed them, then the posts written through the mocks, without the deleted ones.
 *
 * @param state State of the mocks.
 * @returns The posts, in no particular order.
 */
export function getCurrentMockPosts(state: MockPostsState): MockPostSeed[] {
  const seedIds = new Set(MOCK_POST_SEEDS.map(({ id }) => id));
  const seeds = MOCK_POST_SEEDS.map((seed) => state.savedPosts.get(seed.id) ?? seed);
  const written = [...state.savedPosts.values()].filter(({ id }) => !seedIds.has(id));
  return [...seeds, ...written].filter(({ id }) => !state.deletedIds.has(id));
}

/**
 * Gives the workspace of a post of the mocks: its own, or Maison Lumen for a post without one,
 * such as the posts of the mockups.
 *
 * @param post Post of the mocks.
 * @returns The id of its workspace.
 * @example getMockPostWorkspaceId(MOCK_POST_SEEDS[0]); // MOCK_WORKSPACE_ID
 */
export function getMockPostWorkspaceId(post: MockPostSeed): string {
  return post.workspaceId ?? MOCK_WORKSPACE_ID;
}

/** Parameters of {@link listWorkspaceMockPosts}. */
export interface ListWorkspaceMockPostsParams {
  /** State of the mocks, which knows the posts written and deleted. */
  state: MockPostsState;
  /** Id of the workspace of the caller. */
  workspaceId: string;
}

/**
 * Gives the posts of one workspace as they stand, since each route of the API reads the posts of
 * the workspace of its caller only: Maison Lumen holds the posts of the mockups and those written
 * in it, a workspace created during the session (a sign-up) those written in it.
 *
 * @param params The state and the workspace.
 * @returns The posts of the workspace, without the deleted ones, in no particular order.
 * @example listWorkspaceMockPosts({ state: mockPostsState, workspaceId: MOCK_WORKSPACE_ID })
 */
export function listWorkspaceMockPosts({
  state,
  workspaceId,
}: ListWorkspaceMockPostsParams): MockPostSeed[] {
  const isOfWorkspace = (post: MockPostSeed) => getMockPostWorkspaceId(post) === workspaceId;
  return getCurrentMockPosts(state).filter(isOfWorkspace);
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
  /** Workspace of the caller, whose posts alone are listed. */
  workspaceId: string;
  /** Filters of the request. */
  filters: MockPostFilters;
  /** Time of the request, in milliseconds since 1970. */
  now: number;
  /** Workspace of the caller, whose role decides which posts they may move; an admin by default. */
  caller?: SessionResponse['workspace'];
}

/**
 * Lists the posts of a workspace that the filters keep, in the order asked, as the API does: the
 * last changed first, or the earliest planned date first, then the last changed.
 *
 * @param params The state, the workspace, the filters and the time.
 * @returns The answer of `GET /posts`.
 */
export function listMockPosts({ state, workspaceId, filters, now, caller }: ListMockPostsParams) {
  const kept = listWorkspaceMockPosts({ state, workspaceId })
    .filter((post) => keepsMockPost({ post, filters }))
    .sort(
      (first, second) =>
        getMockChangedAt({ seed: second, now }) - getMockChangedAt({ seed: first, now }),
    );
  if (filters.sort === 'scheduled') {
    kept.sort(compareScheduledAt);
  }
  return { items: kept.map((seed) => toMockPost({ seed, now, caller })) };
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
 * Finds a post of the workspace that is not deleted, in Maison Lumen as in a workspace created
 * during the session: a post of another workspace is not found.
 *
 * @param params The state, the workspace and the id.
 * @returns The post of the mocks, or `undefined`, as the API answers 404.
 */
export function findMockPost({
  state,
  workspaceId,
  postId,
}: FindMockPostParams): MockPostSeed | undefined {
  if (typeof postId !== 'string') {
    return undefined;
  }
  return listWorkspaceMockPosts({ state, workspaceId }).find(({ id }) => id === postId);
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

/**
 * Tells whether a post may go back to the drafts, as `unschedule` of the API tells it.
 *
 * @param status Status of the post.
 * @returns Whether it is scheduled or failed.
 */
export function isUnschedulableStatus(status: PostStatus): boolean {
  return UNSCHEDULABLE_STATUSES.includes(status);
}
