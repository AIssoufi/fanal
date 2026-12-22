import { queryOptions } from '@tanstack/react-query';

import { apiClient } from './client';
import { ApiError } from './ApiError';
import {
  DRAFT_STATUSES,
  MISSING_POST_STATUSES,
  POST_ITEM_QUERY_KEY,
  POSTS_QUERY_KEY,
} from './constants';
import type {
  Network,
  PostCreateRequest,
  PostListResponse,
  PostMoveRequest,
  PostResponse,
  PostSort,
  PostStatus,
  PostUpdateRequest,
} from './types';
import { ensureApiSuccess, readApiData } from './utils';

/** Filters of a list of posts, as `GET /posts` takes them. Each one left out keeps every post. */
export interface PostFilters {
  /** Statuses to keep, such as `['draft']`. */
  statuses?: readonly PostStatus[];
  /** Network that a post must go out on. */
  network?: Network;
  /** Text that the title, the body or a message of the thread holds, whatever the case. */
  query?: string;
  /** Order of the list: `updated` (the default) or `scheduled`. */
  sort?: PostSort;
}

/**
 * Reads the posts of the workspace that the filters keep (`GET /posts`). A blank text searches
 * nothing.
 *
 * @param filters Statuses, network, text and order of the list.
 * @returns The posts kept, in the order asked.
 * @throws {ApiError} 401 `invalid-access-token` once the renewal failed, 422 for a filter that the
 *   API does not know, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function listPosts(filters: PostFilters = {}): Promise<PostListResponse> {
  const query = filters.query?.trim();
  const hasQuery = query !== undefined && query !== '';
  return readApiData<PostListResponse>(
    await apiClient.GET('/posts', {
      params: {
        query: {
          status: filters.statuses ? [...filters.statuses] : undefined,
          network: filters.network,
          q: hasQuery ? query : undefined,
          sort: filters.sort,
        },
      },
    }),
  );
}

/**
 * Query of a list of posts, cached by its filters.
 *
 * @param filters Statuses, network, text and order of the list.
 * @returns The options of the query, for `useSuspenseQuery` or a route loader.
 */
export function postsQueryOptions(filters: PostFilters = {}) {
  return queryOptions({
    queryKey: [POSTS_QUERY_KEY, filters] as const,
    queryFn: () => listPosts(filters),
  });
}

/** Parameters of {@link draftsQueryOptions}. */
export interface DraftsQueryParams {
  /** Text to search; a blank one searches nothing. */
  query?: string;
  /** Order of the list. */
  sort?: PostSort;
}

/**
 * Query of the drafts of the workspace, the last changed first unless asked otherwise. Without a
 * text, it shares its cache with the count of the sidebar.
 *
 * @param params Text to search and order.
 * @returns The options of the query.
 * @example draftsQueryOptions({ query: 'live', sort: 'scheduled' })
 */
export function draftsQueryOptions({ query, sort = 'updated' }: DraftsQueryParams = {}) {
  const text = query?.trim();
  return postsQueryOptions({ statuses: DRAFT_STATUSES, sort, ...(text ? { query: text } : {}) });
}

/**
 * Deletes a post of the workspace for the whole team (`DELETE /posts/{post_id}`): only a draft or
 * a post sent back by a review can go.
 *
 * @param postId Id of the post.
 * @throws {ApiError} 403 `role-not-allowed` for a viewer, 404 `post-not-found` for a post already
 *   gone, 409 `post-not-editable` for a post that left the drafts, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function deletePost(postId: string): Promise<void> {
  ensureApiSuccess(
    await apiClient.DELETE('/posts/{post_id}', { params: { path: { post_id: postId } } }),
  );
}

/**
 * Reads a post of the workspace (`GET /posts/{post_id}`), such as a draft to resume.
 *
 * @param postId Id of the post.
 * @returns The post, with its thread and its accounts.
 * @throws {ApiError} 404 `post-not-found` for a post of another workspace or gone, 422 for an id
 *   that is not a UUID, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function getPost(postId: string): Promise<PostResponse> {
  return readApiData<PostResponse>(
    await apiClient.GET('/posts/{post_id}', { params: { path: { post_id: postId } } }),
  );
}

/**
 * Tells whether the read of a post failed because its id names no post of the workspace: the post
 * is gone, belongs to another workspace, or the id is no UUID. Any other error, such as a 5xx or
 * a lost connection, says nothing about the post.
 *
 * @param error Error of {@link getPost}, or any value.
 * @returns Whether the address of the post leads nowhere.
 * @example
 * isMissingPostError(new ApiError({ status: 404 })); // true
 * isMissingPostError(new TypeError('Failed to fetch')); // false
 */
export function isMissingPostError(error: unknown): boolean {
  return error instanceof ApiError && MISSING_POST_STATUSES.includes(error.status);
}

/**
 * Query of one post, under the key of the posts so that a change of any post refreshes it.
 *
 * @param postId Id of the post.
 * @returns The options of the query.
 */
export function postQueryOptions(postId: string) {
  return queryOptions({
    queryKey: [POSTS_QUERY_KEY, POST_ITEM_QUERY_KEY, postId] as const,
    queryFn: () => getPost(postId),
  });
}

/**
 * Saves a new draft of the signed-in user (`POST /posts`).
 *
 * @param values Text, accounts and other values of the draft; a value left out is empty.
 * @returns The draft, saved, with its id.
 * @throws {ApiError} 403 `role-not-allowed` for a viewer, 422 for a value refused (an unknown
 *   account, a text too long), or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function createPost(values: PostCreateRequest): Promise<PostResponse> {
  return readApiData<PostResponse>(await apiClient.POST('/posts', { body: values }));
}

/** Parameters of {@link updatePost}. */
export interface UpdatePostParams {
  /** Id of the post. */
  postId: string;
  /** Values to change; a value left out keeps its own. */
  changes: PostUpdateRequest;
}

/**
 * Changes a draft, or a post sent back by a review (`PATCH /posts/{post_id}`).
 *
 * @param params Post and values to change.
 * @returns The post, changed.
 * @throws {ApiError} 403 `role-not-allowed` for a viewer, 404 `post-not-found` for a post gone,
 *   409 `post-not-editable` for a post that left the drafts, 422 for a value refused, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function updatePost({ postId, changes }: UpdatePostParams): Promise<PostResponse> {
  return readApiData<PostResponse>(
    await apiClient.PATCH('/posts/{post_id}', {
      params: { path: { post_id: postId } },
      body: changes,
    }),
  );
}

/** Parameters of {@link movePost}. */
export interface MovePostParams {
  /** Id of the post. */
  postId: string;
  /** Its new planned date, ahead of now, in ISO 8601 with its offset. */
  scheduledAt: string;
  /**
   * Planned date that the user saw, as the API gave it; `null` for a draft without one. The API
   * refuses the move when the post has another date by now.
   */
  seenScheduledAt: string | null;
}

/**
 * Moves a post to another date (`POST /posts/{post_id}/move`), and changes nothing else: it keeps
 * its status and its repetition, and what waits to publish it follows.
 *
 * @param params The post, its new date and the one that the user saw.
 * @returns The post, at its new date.
 * @throws {ApiError} 403 `role-not-allowed`, `post-move-admin-only` or
 *   `post-move-review-required` for a user who may not move it, 404 `post-not-found`, 409
 *   `post-changed` for a post that has another date by now, 409 `post-already-sent`, 409
 *   `post-move-failed-post`, 422 `invalid-request` with `past_date` for a date that is not ahead,
 *   or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function movePost({
  postId,
  scheduledAt,
  seenScheduledAt,
}: MovePostParams): Promise<PostResponse> {
  const body: PostMoveRequest = { scheduled_at: scheduledAt, seen_scheduled_at: seenScheduledAt };
  return readApiData<PostResponse>(
    await apiClient.POST('/posts/{post_id}/move', { params: { path: { post_id: postId } }, body }),
  );
}

/**
 * Schedules a draft for its planned date (`POST /posts/{post_id}/schedule`): its status becomes
 * `scheduled`. The real sending comes with T13.
 *
 * @param postId Id of the draft.
 * @returns The post, scheduled.
 * @throws {ApiError} 403 `role-not-allowed` for a viewer, 404 `post-not-found`, 409
 *   `post-not-schedulable` for a post that is not a draft, 422 `invalid-request` with one issue
 *   per missing value (`no_text`, `no_account`, `too_long`, `no_date`, `past_date`), or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function schedulePost(postId: string): Promise<PostResponse> {
  return readApiData<PostResponse>(
    await apiClient.POST('/posts/{post_id}/schedule', { params: { path: { post_id: postId } } }),
  );
}

/**
 * Takes a scheduled post back to the drafts (`POST /posts/{post_id}/unschedule`), as « Annuler la
 * programmation » does: it keeps its date and its accounts, and leaves the queue.
 *
 * @param postId Id of the scheduled post.
 * @returns The post, back in the drafts.
 * @throws {ApiError} 403 `role-not-allowed` for a viewer, 404 `post-not-found`, 409
 *   `post-not-unschedulable` for a post that is neither scheduled nor failed, such as one that
 *   went out, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function unschedulePost(postId: string): Promise<PostResponse> {
  return readApiData<PostResponse>(
    await apiClient.POST('/posts/{post_id}/unschedule', {
      params: { path: { post_id: postId } },
    }),
  );
}

/**
 * Sends a failed post again as it is (`POST /posts/{post_id}/retry`), as « Réessayer tel quel »
 * does: its failed accounts get 5 new tries, at once, and the published ones are never sent
 * again. The post is scheduled until the queue settles it.
 *
 * @param postId Id of the failed post.
 * @returns The post, scheduled again.
 * @throws {ApiError} 403 `role-not-allowed` for a viewer, 404 `post-not-found`, 409
 *   `post-not-retryable` for a post that has not failed, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function retryPost(postId: string): Promise<PostResponse> {
  return readApiData<PostResponse>(
    await apiClient.POST('/posts/{post_id}/retry', { params: { path: { post_id: postId } } }),
  );
}

/**
 * Publishes a draft now (`POST /posts/{post_id}/publish-now`): its planned date becomes the time
 * of the request and its status `scheduled`, until the real sending of T13.
 *
 * @param postId Id of the draft.
 * @returns The post, scheduled for now.
 * @throws {ApiError} 403 `role-not-allowed` for a viewer, 404 `post-not-found`, 409
 *   `post-not-schedulable` for a post that is not a draft, 422 `invalid-request` with one issue
 *   per missing value (`no_text`, `no_account`, `too_long`), or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function publishPostNow(postId: string): Promise<PostResponse> {
  return readApiData<PostResponse>(
    await apiClient.POST('/posts/{post_id}/publish-now', {
      params: { path: { post_id: postId } },
    }),
  );
}
