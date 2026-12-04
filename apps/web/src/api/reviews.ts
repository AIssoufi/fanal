import { queryOptions } from '@tanstack/react-query';

import { apiClient } from './client';
import { POST_HISTORY_QUERY_KEY, POSTS_QUERY_KEY } from './constants';
import type { PostHistoryResponse, PostResponse } from './types';
import { readApiData } from './utils';

/**
 * Submits a draft, or a post sent back by a review, to the admins (`POST /posts/{post_id}/submit`),
 * as an editor whose posts go through a review does instead of scheduling it: its status becomes
 * `pending_review` until an admin approves it or asks for changes.
 *
 * @param postId Id of the post.
 * @returns The post, waiting for a review.
 * @throws {ApiError} 403 `role-not-allowed` for a viewer, 404 `post-not-found`, 409
 *   `review-not-required` for a member who schedules without a review, 409 `post-not-submittable`
 *   for a post out of the drafts, 422 `invalid-request` with one issue per missing value
 *   (`no_text`, `no_account`, `too_long`, `no_alt_text`, `no_date`, `past_date`), or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function submitPost(postId: string): Promise<PostResponse> {
  return readApiData<PostResponse>(
    await apiClient.POST('/posts/{post_id}/submit', { params: { path: { post_id: postId } } }),
  );
}

/**
 * Reads what happened to a post (`GET /posts/{post_id}/history`): its submissions and the
 * decisions of its reviews, the latest first, then the writing of its draft.
 *
 * @param postId Id of the post.
 * @returns The history of the post.
 * @throws {ApiError} 404 `post-not-found`, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function getPostHistory(postId: string): Promise<PostHistoryResponse> {
  return readApiData<PostHistoryResponse>(
    await apiClient.GET('/posts/{post_id}/history', { params: { path: { post_id: postId } } }),
  );
}

/**
 * Query of the history of a post, under the key of the posts so that a change of any post, such
 * as a submission, refreshes it.
 *
 * @param postId Id of the post.
 * @returns The options of the query.
 */
export function postHistoryQueryOptions(postId: string) {
  return queryOptions({
    queryKey: [POSTS_QUERY_KEY, POST_HISTORY_QUERY_KEY, postId] as const,
    queryFn: () => getPostHistory(postId),
  });
}
