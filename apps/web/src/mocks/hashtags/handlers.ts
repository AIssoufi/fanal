import { http, HttpResponse } from 'msw/http';

import { MOCK_PROBLEMS } from '../auth/constants';
import { problemResponse } from '../auth/responses';
import { mockAuthState } from '../auth/state';
import { MOCK_WORKSPACE_ID } from '../posts/constants';
import { findMockCaller } from '../profile/utils';
import { apiUrl } from '../utils';
import { MOCK_HASHTAGS, MOCK_INVALID_LIMIT } from './constants';
import { readMockHashtagLimit } from './utils';

/**
 * Mock of `GET /hashtags`, which answers the six hashtags of the Main mockup for Maison Lumen,
 * up to the `limit` of the request, and none for any other workspace. Unlike the API, it does
 * not count the hashtags of the posts of the mocks. A missing or unknown token answers 401, a
 * limit out of range 422.
 */
export const hashtagHandlers = [
  http.get(apiUrl('/hashtags'), ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const limit = readMockHashtagLimit(new URL(request.url).searchParams.get('limit'));
    if (limit === undefined) {
      return problemResponse({
        problem: MOCK_INVALID_LIMIT,
        errors: [{ field: 'limit', code: 'invalid' }],
      });
    }
    const isDemoWorkspace = caller.account.workspace.id === MOCK_WORKSPACE_ID;
    return HttpResponse.json({ items: isDemoWorkspace ? MOCK_HASHTAGS.slice(0, limit) : [] });
  }),
];
