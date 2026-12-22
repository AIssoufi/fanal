import { http, HttpResponse } from 'msw/http';

import { MOCK_PROBLEMS } from '../auth/constants';
import { problemResponse, readJson } from '../auth/responses';
import { mockAuthState } from '../auth/state';
import type { MockAccount } from '../auth/types';
import { MOCK_POST_PROBLEMS } from '../posts/constants';
import { findMockSendingIssues, sendMockPost } from '../posts/sending';
import { mockPostsState } from '../posts/state';
import type { MockPostSeed } from '../posts/types';
import { findMockPost, stampMockChange, toMockPost } from '../posts/utils';
import { findMockCaller } from '../profile/utils';
import { apiUrl } from '../utils';
import { mockAccountsState } from '../accounts/state';
import { listMockPostAccounts } from '../accounts/postAccounts';
import { MOCK_REVIEW_PROBLEMS, SUBMITTABLE_STATUSES } from './constants';
import { mockReviewsState } from './state';
import {
  addMockEvent,
  canMockCancelDecision,
  cancelMockDecision,
  listMockHistory,
  mockPostNeedsReview,
  readMockReviewComment,
} from './utils';

/** Parameters of {@link findMockPendingPost}. */
interface FindMockPendingPostParams {
  /** Request received by a mock of a decision. */
  request: Request;
  /** Id of the post, from the path of the request, as MSW reads it. */
  postId: string | readonly string[] | undefined;
}

/** Admin who decides and the post that waits, or the answer that refuses the decision. */
type MockDecision =
  | { account: MockAccount; post: MockPostSeed; refusal?: never }
  | { account?: never; post?: never; refusal: Response };

/**
 * Finds the post that an admin decides on, as the API checks it: a missing or unknown token
 * answers 401, a member who is not an admin 403, an unknown post 404, a post that waits for no
 * review 409.
 *
 * @param params The request and the id of the post.
 * @returns The admin and the post, or the answer that refuses the decision.
 */
function findMockPendingPost({ request, postId }: FindMockPendingPostParams): MockDecision {
  const caller = findMockCaller({ state: mockAuthState, request });
  if (!caller) {
    return { refusal: problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken }) };
  }
  const { account } = caller;
  if (account.workspace.role !== 'admin') {
    return { refusal: problemResponse({ problem: MOCK_POST_PROBLEMS.roleNotAllowed }) };
  }
  const post = findMockPost({ state: mockPostsState, workspaceId: account.workspace.id, postId });
  if (!post) {
    return { refusal: problemResponse({ problem: MOCK_POST_PROBLEMS.postNotFound }) };
  }
  if (post.status !== 'pending_review') {
    return { refusal: problemResponse({ problem: MOCK_REVIEW_PROBLEMS.postNotPendingReview }) };
  }
  return { account, post };
}

/**
 * Mocks of the routes of the reviews, which behave as the API for the workspace of the access
 * token: an editor whose posts go through a review, or who posts on an account that asks one,
 * submits a post, an admin approves it or asks for changes, then may cancel that decision, and
 * every member reads the history of a post. A missing or unknown token answers 401.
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
    if (!mockPostNeedsReview({ workspace, post, accounts: mockAccountsState })) {
      return problemResponse({ problem: MOCK_REVIEW_PROBLEMS.reviewNotRequired });
    }
    const now = Date.now();
    const accounts = listMockPostAccounts({
      state: mockAccountsState,
      workspaceId: workspace.id,
      networks: post.networks,
    });
    const issues = findMockSendingIssues({ post, needsDate: true, now, accounts });
    if (issues.length > 0) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.invalidRequest, errors: issues });
    }
    const submitted = {
      ...stampMockChange({ seed: post, now }),
      status: 'pending_review' as const,
    };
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
    return HttpResponse.json(toMockPost({ seed: submitted, now, caller: account.workspace }));
  }),

  http.post(apiUrl('/posts/{post_id}/approve'), async ({ request, params }) => {
    const decision = findMockPendingPost({ request, postId: params.post_id });
    if (decision.refusal) {
      return decision.refusal;
    }
    const { account, post } = decision;
    const { comment, issues } = readMockReviewComment({
      body: await readJson(request),
      isRequired: false,
    });
    if (issues) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.invalidRequest, errors: issues });
    }
    const now = Date.now();
    const accounts = listMockPostAccounts({
      state: mockAccountsState,
      workspaceId: account.workspace.id,
      networks: post.networks,
    });
    const sendingIssues = findMockSendingIssues({ post, needsDate: true, now, accounts });
    if (sendingIssues.length > 0) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.invalidRequest, errors: sendingIssues });
    }
    const approved = sendMockPost({ post, scheduledAt: post.scheduledAt ?? '', now });
    mockPostsState.savedPosts.set(approved.id, approved);
    addMockEvent({
      state: mockReviewsState,
      seed: post,
      now,
      event: {
        kind: 'approved',
        member: { id: account.id, name: account.name },
        at: new Date(now).toISOString(),
        comment,
      },
    });
    return HttpResponse.json(toMockPost({ seed: approved, now, caller: account.workspace }));
  }),

  http.post(apiUrl('/posts/{post_id}/request-changes'), async ({ request, params }) => {
    const decision = findMockPendingPost({ request, postId: params.post_id });
    if (decision.refusal) {
      return decision.refusal;
    }
    const { account, post } = decision;
    const { comment, issues } = readMockReviewComment({
      body: await readJson(request),
      isRequired: true,
    });
    if (issues) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.invalidRequest, errors: issues });
    }
    const now = Date.now();
    const sentBack = {
      ...stampMockChange({ seed: post, now }),
      status: 'changes_requested' as const,
    };
    mockPostsState.savedPosts.set(sentBack.id, sentBack);
    addMockEvent({
      state: mockReviewsState,
      seed: post,
      now,
      event: {
        kind: 'changes_requested',
        member: { id: account.id, name: account.name },
        at: new Date(now).toISOString(),
        comment,
      },
    });
    return HttpResponse.json(toMockPost({ seed: sentBack, now, caller: account.workspace }));
  }),

  http.post(apiUrl('/posts/{post_id}/cancel-decision'), ({ request, params }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const { account } = caller;
    if (account.workspace.role !== 'admin') {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.roleNotAllowed });
    }
    const post = findMockPost({
      state: mockPostsState,
      workspaceId: account.workspace.id,
      postId: params.post_id,
    });
    if (!post) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.postNotFound });
    }
    const now = Date.now();
    const decided = { state: mockReviewsState, seed: post, now };
    if (!canMockCancelDecision({ ...decided, caller: account })) {
      return problemResponse({ problem: MOCK_REVIEW_PROBLEMS.decisionNotCancellable });
    }
    const pending = cancelMockDecision(decided);
    mockPostsState.savedPosts.set(pending.id, pending);
    return HttpResponse.json(toMockPost({ seed: pending, now, caller: account.workspace }));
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
      listMockHistory({
        state: mockReviewsState,
        seed: post,
        now: Date.now(),
        caller: caller.account,
      }),
    );
  }),
];
