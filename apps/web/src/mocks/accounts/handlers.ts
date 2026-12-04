import { http, HttpResponse } from 'msw/http';

import { MOCK_PROBLEMS } from '../auth/constants';
import { problemResponse } from '../auth/responses';
import { mockAuthState } from '../auth/state';
import { MOCK_WORKSPACE_ID } from '../posts/constants';
import { findMockCaller } from '../profile/utils';
import { apiUrl } from '../utils';
import { MOCK_ACCOUNTS } from './constants';

/**
 * Mock of `GET /accounts`, which behaves as the API for the workspace of the access token:
 * Maison Lumen holds the five accounts of the Main mockup, any other workspace none. A missing or
 * unknown token answers 401.
 */
export const accountHandlers = [
  http.get(apiUrl('/accounts'), ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const isDemoWorkspace = caller.account.workspace.id === MOCK_WORKSPACE_ID;
    return HttpResponse.json({ items: isDemoWorkspace ? [...MOCK_ACCOUNTS] : [] });
  }),
];
