import { http, HttpResponse } from 'msw/http';

import { CREATED_STATUS, MOCK_PROBLEMS, NO_CONTENT_STATUS } from '../auth/constants';
import { problemResponse, readJson } from '../auth/responses';
import { mockAuthState } from '../auth/state';
import { findMockCaller } from '../profile/utils';
import { mockAccountsState } from '../accounts/state';
import { listMockPostAccounts } from '../accounts/postAccounts';
import { listMockAccounts } from '../accounts/utils';
import { MOCK_REVIEW_PROBLEMS } from '../reviews/constants';
import { mockPostNeedsReview } from '../reviews/utils';
import { apiUrl } from '../utils';
import { listMockCalendar, readMockCalendarQuery } from './calendar';
import { MOCK_POST_PROBLEMS } from './constants';
import { findMockMoveRefusal, moveMockPost, readMockMove } from './moving';
import { applyMockPostValues, newMockPost, readMockPostValues } from './saving';
import { findMockSendingIssues, retryMockPost, sendMockPost, unscheduleMockPost } from './sending';
import { mockPostsState } from './state';
import {
  findMockPost,
  isEditableStatus,
  isUnschedulableStatus,
  listMockPosts,
  readMockPostFilters,
  toMockPost,
} from './utils';

/** Parameters of {@link sendingHandler}. */
interface SendingHandlerParams {
  /** Route that sends a draft out. */
  route: '/posts/{post_id}/schedule' | '/posts/{post_id}/publish-now';
  /** Whether the route sends the draft at its planned date, which it then needs, or now. */
  atPlannedDate: boolean;
}

/**
 * Mocks a route that sends a draft out, as the API does until T13: the draft becomes `scheduled`,
 * at its planned date or now. An editor whose posts go through a review, or who posts on an
 * account that asks one, gets 403, a post out of the drafts 409, a missing value 422.
 *
 * @param params The route and when it sends the draft.
 * @returns The handler of the route.
 */
function sendingHandler({ route, atPlannedDate }: SendingHandlerParams) {
  return http.post(apiUrl(route), ({ request, params }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const { workspace } = caller.account;
    if (workspace.role === 'viewer') {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.roleNotAllowed });
    }
    if (workspace.requires_review) {
      return problemResponse({ problem: MOCK_REVIEW_PROBLEMS.reviewRequired });
    }
    const post = findMockPost({
      state: mockPostsState,
      workspaceId: workspace.id,
      postId: params.post_id,
    });
    if (!post) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.postNotFound });
    }
    if (post.status !== 'draft') {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.postNotSchedulable });
    }
    if (mockPostNeedsReview({ workspace, post, accounts: mockAccountsState })) {
      return problemResponse({ problem: MOCK_REVIEW_PROBLEMS.reviewRequired });
    }
    const now = Date.now();
    const accounts = listMockPostAccounts({
      state: mockAccountsState,
      workspaceId: workspace.id,
      networks: post.networks,
    });
    const issues = findMockSendingIssues({ post, needsDate: atPlannedDate, now, accounts });
    if (issues.length > 0) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.invalidRequest, errors: issues });
    }
    const scheduledAt = atPlannedDate ? (post.scheduledAt ?? '') : new Date(now).toISOString();
    const sent = sendMockPost({ post, scheduledAt, now });
    mockPostsState.savedPosts.set(sent.id, sent);
    return HttpResponse.json(toMockPost({ seed: sent, now, caller: workspace }));
  });
}

/**
 * Mocks of the `/posts` routes that the Drafts screen and the editor call, which behave as the
 * API for the workspace of the access token: Maison Lumen holds the posts of the Drafts mockup,
 * and each workspace the posts written in it during the session, those of a sign-up included.
 * A missing or unknown token answers 401, and a viewer who writes 403.
 */
export const postHandlers = [
  http.get(apiUrl('/posts'), ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    return HttpResponse.json(
      listMockPosts({
        state: mockPostsState,
        workspaceId: caller.account.workspace.id,
        filters: readMockPostFilters(new URL(request.url)),
        now: Date.now(),
        caller: caller.account.workspace,
      }),
    );
  }),

  http.get(apiUrl('/calendar'), ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const { period, networks, issues } = readMockCalendarQuery(new URL(request.url));
    if (!period) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.invalidRequest, errors: issues });
    }
    return HttpResponse.json(
      listMockCalendar({
        state: mockPostsState,
        workspaceId: caller.account.workspace.id,
        period,
        networks,
        now: Date.now(),
        caller: caller.account.workspace,
      }),
    );
  }),

  http.get(apiUrl('/posts/{post_id}'), ({ request, params }) => {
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
      toMockPost({ seed: post, now: Date.now(), caller: caller.account.workspace }),
    );
  }),

  http.post(apiUrl('/posts'), async ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const { account } = caller;
    if (account.workspace.role === 'viewer') {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.roleNotAllowed });
    }
    const { values, issues } = readMockPostValues({
      body: await readJson(request),
      accounts: listMockAccounts({ state: mockAccountsState, workspaceId: account.workspace.id }),
    });
    if (issues) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.invalidRequest, errors: issues });
    }
    const now = Date.now();
    const post = newMockPost({
      id: crypto.randomUUID(),
      workspaceId: account.workspace.id,
      author: { id: account.id, name: account.name },
      values,
      now,
    });
    mockPostsState.savedPosts.set(post.id, post);
    return HttpResponse.json(toMockPost({ seed: post, now, caller: account.workspace }), {
      status: CREATED_STATUS,
    });
  }),

  http.patch(apiUrl('/posts/{post_id}'), async ({ request, params }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const { workspace } = caller.account;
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
    if (!isEditableStatus(post.status)) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.postNotEditable });
    }
    const { values, issues } = readMockPostValues({
      body: await readJson(request),
      accounts: listMockAccounts({ state: mockAccountsState, workspaceId: workspace.id }),
    });
    if (issues) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.invalidRequest, errors: issues });
    }
    const now = Date.now();
    const changed = applyMockPostValues({ post, values, now });
    mockPostsState.savedPosts.set(changed.id, changed);
    return HttpResponse.json(toMockPost({ seed: changed, now, caller: workspace }));
  }),

  http.delete(apiUrl('/posts/{post_id}'), ({ request, params }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const { workspace } = caller.account;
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
    if (!isEditableStatus(post.status)) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.postNotEditable });
    }
    mockPostsState.deletedIds.add(post.id);
    return new HttpResponse(null, { status: NO_CONTENT_STATUS });
  }),

  http.post(apiUrl('/posts/{post_id}/move'), async ({ request, params }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const { workspace } = caller.account;
    const { move, issues } = readMockMove(await readJson(request));
    if (issues) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.invalidRequest, errors: issues });
    }
    const post = findMockPost({
      state: mockPostsState,
      workspaceId: workspace.id,
      postId: params.post_id,
    });
    if (!post) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.postNotFound });
    }
    const now = Date.now();
    const refusal = findMockMoveRefusal({ post, move, now, caller: workspace });
    if (refusal) {
      return problemResponse(refusal);
    }
    const moved = moveMockPost({ post, scheduledAt: move.scheduledAt, now });
    mockPostsState.savedPosts.set(moved.id, moved);
    return HttpResponse.json(toMockPost({ seed: moved, now, caller: workspace }));
  }),

  sendingHandler({ route: '/posts/{post_id}/schedule', atPlannedDate: true }),
  sendingHandler({ route: '/posts/{post_id}/publish-now', atPlannedDate: false }),

  http.post(apiUrl('/posts/{post_id}/unschedule'), ({ request, params }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const { workspace } = caller.account;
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
    if (!isUnschedulableStatus(post.status)) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.postNotUnschedulable });
    }
    const now = Date.now();
    const draft = unscheduleMockPost({ post, now });
    mockPostsState.savedPosts.set(draft.id, draft);
    return HttpResponse.json(toMockPost({ seed: draft, now, caller: workspace }));
  }),

  http.post(apiUrl('/posts/{post_id}/retry'), ({ request, params }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const { workspace } = caller.account;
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
    if (post.status !== 'failed') {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.postNotRetryable });
    }
    const now = Date.now();
    const sent = retryMockPost({ post, now });
    mockPostsState.savedPosts.set(sent.id, sent);
    return HttpResponse.json(toMockPost({ seed: sent, now, caller: workspace }));
  }),
];
