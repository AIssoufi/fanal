import { http, HttpResponse } from 'msw/http';

import { CREATED_STATUS, MOCK_PROBLEMS, NO_CONTENT_STATUS } from '../auth/constants';
import { problemResponse, readJson } from '../auth/responses';
import { mockAuthState } from '../auth/state';
import { findMockCaller } from '../profile/utils';
import { apiUrl } from '../utils';
import { MOCK_POST_PROBLEMS } from './constants';
import { applyMockPostValues, newMockPost, readMockPostValues } from './saving';
import { mockPostsState } from './state';
import {
  findMockPost,
  isEditableStatus,
  listMockPosts,
  readMockPostFilters,
  toMockPost,
} from './utils';

/**
 * Mocks of the `/posts` routes that the Drafts screen and the editor call, which behave as the
 * API for the workspace of the access token: Maison Lumen holds the posts of the Drafts mockup,
 * any other workspace none. A missing or unknown token answers 401, and a viewer who writes 403.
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
    return HttpResponse.json(toMockPost({ seed: post, now: Date.now() }));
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
    const { values, issues } = readMockPostValues(await readJson(request));
    if (issues) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.invalidRequest, errors: issues });
    }
    const now = Date.now();
    const post = newMockPost({
      id: crypto.randomUUID(),
      author: { id: account.id, name: account.name },
      values,
      now,
    });
    mockPostsState.savedPosts.set(post.id, post);
    return HttpResponse.json(toMockPost({ seed: post, now }), { status: CREATED_STATUS });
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
    const { values, issues } = readMockPostValues(await readJson(request));
    if (issues) {
      return problemResponse({ problem: MOCK_POST_PROBLEMS.invalidRequest, errors: issues });
    }
    const now = Date.now();
    const changed = applyMockPostValues({ post, values, now });
    mockPostsState.savedPosts.set(changed.id, changed);
    return HttpResponse.json(toMockPost({ seed: changed, now }));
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
];
