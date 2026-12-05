import { http, HttpResponse } from 'msw/http';

import { MOCK_PROBLEMS } from '../auth/constants';
import { problemResponse } from '../auth/responses';
import { mockAuthState } from '../auth/state';
import { findMockCaller } from '../profile/utils';
import { apiUrl } from '../utils';
import { MOCK_INVALID_MENTION_REQUEST } from './constants';
import { readMockMentionSearch, searchMockMentions } from './utils';

/**
 * Mock of `GET /mentions`, which searches the four accounts of the Main mockup as the API searches
 * the directory of the Simulator, for any workspace. A missing or unknown token answers 401, a
 * limit out of range or a search over 100 characters 422.
 */
export const mentionHandlers = [
  http.get(apiUrl('/mentions'), ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const search = readMockMentionSearch(new URL(request.url).searchParams);
    if (search === undefined) {
      return problemResponse({ problem: MOCK_INVALID_MENTION_REQUEST });
    }
    return HttpResponse.json({ items: searchMockMentions(search) });
  }),
];
