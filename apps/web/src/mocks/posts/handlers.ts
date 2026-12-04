import { http, HttpResponse } from 'msw/http';

import { MOCK_PROBLEMS, NO_CONTENT_STATUS } from '../auth/constants';
import { problemResponse } from '../auth/responses';
import { mockAuthState } from '../auth/state';
import { findMockCaller } from '../profile/utils';
import { apiUrl } from '../utils';
import { MOCK_POST_PROBLEMS } from './constants';
import { mockPostsState } from './state';
import { findMockPost, isEditableStatus, listMockPosts, readMockPostFilters } from './utils';

/**
 * Mocks of the `/posts` routes that the Drafts screen calls, which behave as the API for the
 * workspace of the access token: Maison Lumen holds the posts of the Drafts mockup, any other
 * workspace none. A missing or unknown token answers 401. Writing and changing a post come with
 * the editor (T10).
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
