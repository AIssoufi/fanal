import { queryOptions } from '@tanstack/react-query';

import { apiClient } from './client';
import { PENDING_REVIEW_STATUSES, POST_HISTORY_QUERY_KEY, POSTS_QUERY_KEY } from './constants';
import { postsQueryOptions } from './posts';
import type { ApprovalRequest, ChangesRequest, PostHistoryResponse, PostResponse } from './types';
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

/** Parameters of {@link approvePost} and {@link requestPostChanges}. */
export interface ReviewDecisionParams {
  /** Id of the post that waits for a review. */
  postId: string;
  /**
   * Comment of the admin for the member who submitted the post: optional to approve, a blank
   * one counting as none, and required to ask for changes.
   *
   * @default ''
   */
  comment?: string;
}

/**
 * Approves a post that waits for a review (`POST /posts/{post_id}/approve`): it is scheduled for
 * its planned date, and the member who submitted it receives an e-mail, with the comment.
 *
 * @param params The post and the comment of the admin.
 * @returns The post, scheduled.
 * @throws {ApiError} 403 `role-not-allowed` for a member who is not an admin, 404
 *   `post-not-found`, 409 `post-not-pending-review` for a post that waits for no review, 422
 *   `invalid-request` for a comment too long or a post no longer ready, such as `past_date` when
 *   its date passed meanwhile, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function approvePost({
  postId,
  comment = '',
}: ReviewDecisionParams): Promise<PostResponse> {
  const body: ApprovalRequest = { comment };
  return readApiData<PostResponse>(
    await apiClient.POST('/posts/{post_id}/approve', {
      params: { path: { post_id: postId } },
      body,
    }),
  );
}

/**
 * Sends a post that waits for a review back to the drafts (`POST /posts/{post_id}/request-changes`),
 * with what to change, which the member who submitted it receives by e-mail.
 *
 * @param params The post and the comment of the admin.
 * @returns The post, `changes_requested`.
 * @throws {ApiError} 403 `role-not-allowed` for a member who is not an admin, 404
 *   `post-not-found`, 409 `post-not-pending-review`, 422 `invalid-request` with `blank_comment`
 *   on `comment` for a blank comment, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function requestPostChanges({
  postId,
  comment = '',
}: ReviewDecisionParams): Promise<PostResponse> {
  const body: ChangesRequest = { comment };
  return readApiData<PostResponse>(
    await apiClient.POST('/posts/{post_id}/request-changes', {
      params: { path: { post_id: postId } },
      body,
    }),
  );
}

/**
 * Cancels the last decision of the admin on a post (`POST /posts/{post_id}/cancel-decision`),
 * « Annuler ma décision » of the Review screen: the post waits for a review again, the decision
 * leaves its history, and an approved post leaves the queue of the publications.
 *
 * @param postId Id of the post.
 * @returns The post, `pending_review`.
 * @throws {ApiError} 403 `role-not-allowed` for a member who is not an admin, 404
 *   `post-not-found`, 409 `decision-not-cancellable` when another admin took the last decision
 *   or the post moved since, such as an approved post that reached its date, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function cancelPostDecision(postId: string): Promise<PostResponse> {
  return readApiData<PostResponse>(
    await apiClient.POST('/posts/{post_id}/cancel-decision', {
      params: { path: { post_id: postId } },
    }),
  );
}

/**
 * Reads what happened to a post (`GET /posts/{post_id}/history`): its submissions and the
 * decisions of its reviews, the latest first, then the writing of its draft, and whether the
 * caller may still cancel its last decision (`can_cancel_decision`).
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

/**
 * Query of the posts that wait for a review, the soonest planned first, as the Dashboard mockup
 * lists them. The page of `/validation` and the count of the sidebar share its cache, so that a
 * decision updates both.
 *
 * @returns The options of the query.
 */
export function pendingPostsQueryOptions() {
  return postsQueryOptions({ statuses: PENDING_REVIEW_STATUSES, sort: 'scheduled' });
}
