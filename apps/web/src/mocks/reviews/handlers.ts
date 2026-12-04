import { http, HttpResponse } from 'msw/http';

import { MOCK_PROBLEMS } from '../auth/constants';
import { problemResponse } from '../auth/responses';
import { mockAuthState } from '../auth/state';
import { MOCK_POST_PROBLEMS } from '../posts/constants';
import { findMockSendingIssues } from '../posts/sending';
import { mockPostsState } from '../posts/state';
import { findMockPost, toMockPost } from '../posts/utils';
import { findMockCaller } from '../profile/utils';
import { apiUrl } from '../utils';
import { MOCK_REVIEW_PROBLEMS, SUBMITTABLE_STATUSES } from './constants';
import { mockReviewsState } from './state';
import { addMockEvent, listMockHistory } from './utils';

/**
 * Mocks of the routes of the reviews, which behave as the API for the workspace of the access
 * token: an editor whose posts go through a review submits a post, and every member reads the
 * history of a post. A missing or unknown token answers 401.
 */
export const reviewHandlers = [
  http.post(apiUrl('/posts/{post_id}/submit'), ({ request, params }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const { account } = caller;
    const { workspace } = account;
    if (workspace.role === 'viewer') {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.roleNotAllowed });
    }
    if (!workspace.requires_review) {
      return problemResponse({ problem: MOCK_REVIEW_PROBLEMS.reviewNotRequired });
    }
    const post = findMockPost({
      state: mockPostsState,
      workspaceId: workspace.id,
      postId: params.post_id,
    });
    if (!post) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.postNotFound });
    }
    if (!SUBMITTABLE_STATUSES.includes(post.status)) {
      return problemResponse({ problem: MOCK_REVIEW_PROBLEMS.postNotSubmittable });
    }
    const now = Date.now();
    const issues = findMockSendingIssues({ post, needsDate: true, now });
    if (issues.length > 0) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.invalidRequest, errors: issues });
    }
    const submitted = { ...post, status: 'pending_review' as const, changedAt: now };
    mockPostsState.savedPosts.set(submitted.id, submitted);
    addMockEvent({
      state: mockReviewsState,
      seed: post,
      now,
      event: {
        kind: 'submitted',
        member: { id: account.id, name: account.name },
        at: new Date(now).toISOString(),
        comment: null,
      },
    });
    return HttpResponse.json(toMockPost({ seed: submitted, now }));
  }),

  http.get(apiUrl('/posts/{post_id}/history'), ({ request, params }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const post = findMockPost({
      state: mockPostsState,
      workspaceId: caller.account.workspace.id,
      postId: params.post_id,
    });
    if (!post) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.postNotFound });
    }
    return HttpResponse.json(
      listMockHistory({ state: mockReviewsState, seed: post, now: Date.now() }),
    );
  }),
];
