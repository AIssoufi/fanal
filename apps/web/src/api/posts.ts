import { queryOptions } from '@tanstack/react-query';

import { apiClient } from './client';
import { DRAFT_STATUSES, POSTS_QUERY_KEY } from './constants';
import type { Network, PostListResponse, PostSort, PostStatus } from './types';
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
