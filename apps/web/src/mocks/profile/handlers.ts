import { http, HttpResponse } from 'msw/http';

import { MOCK_PROBLEMS, NO_CONTENT_STATUS } from '../auth/constants';
import { problemResponse, readJson } from '../auth/responses';
import { mockAuthState } from '../auth/state';
import { isMockDemoVisitor } from '../auth/utils';
import { apiUrl } from '../utils';
import {
  changeMockPassword,
  findAddressOwner,
  findMockCaller,
  findPasswordChangeIssues,
  findProfileUpdateIssues,
  toMockProfile,
  updateMockProfile,
} from './utils';

/**
 * Mocks of the `/me` routes, which behave as the API for the account of the access token: they
 * read and change the profile, and change the password, which closes the other sessions of the
 * account. An account without a password, such as Jade Morel once signed up with Google, chooses
 * its first one without a current password; Visiteur Démo keeps none (403). A missing or unknown
 * token answers 401, after which the app renews its session once. The mocks count no attempts: a
 * wrong current password never answers 429.
 */
export const profileHandlers = [
  http.get(apiUrl('/me'), ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    return HttpResponse.json(toMockProfile({ state: mockAuthState, ...caller }));
  }),

  http.patch(apiUrl('/me'), async ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const body = await readJson(request);
    const errors = findProfileUpdateIssues(body);
    if (errors.length > 0) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidRequest, errors });
    }
    const { account } = caller;
    if (findAddressOwner({ state: mockAuthState, account, body })) {
      return problemResponse({ problem: MOCK_PROBLEMS.emailTaken });
    }
    updateMockProfile({ account, body });
    return HttpResponse.json(toMockProfile({ state: mockAuthState, ...caller }));
  }),

  http.post(apiUrl('/me/password'), async ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const body = await readJson(request);
    const errors = findPasswordChangeIssues(body);
    if (errors.length > 0) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidRequest, errors });
    }
    if (isMockDemoVisitor(caller.account.email)) {
      return problemResponse({ problem: MOCK_PROBLEMS.demoAccountLocked });
    }
    const refusal = changeMockPassword({ state: mockAuthState, ...caller, body });
    if (refusal !== undefined) {
      return problemResponse({
        problem: MOCK_PROBLEMS.invalidRequest,
        errors: [{ field: 'current_password', code: refusal }],
      });
    }
    return new HttpResponse(null, { status: NO_CONTENT_STATUS });
  }),
];
