import { http, HttpResponse } from 'msw/http';

import { PROBLEM_TYPE_BASE } from '../../api/constants';
import type { ProblemIssue } from '../../api/types';
import { apiUrl } from '../utils';
import {
  ACCEPTED_STATUS,
  CREATED_STATUS,
  MOCK_PROBLEMS,
  NO_CONTENT_STATUS,
  PROBLEM_MEDIA_TYPE,
} from './constants';
import {
  createMockResetLink,
  findResetCheckIssues,
  findResetConfirmIssues,
  findResetLinkAccount,
  findResetRequestIssues,
  resetMockPassword,
} from './passwordReset';
import { mockAuthState } from './state';
import {
  closeMockSession,
  findLoginIssues,
  findSignupIssues,
  findMockAccount,
  openMockSession,
  readBodyMembers,
  renewMockSession,
  toMockAccount,
} from './utils';

/** Problem that a mock answers, from {@link MOCK_PROBLEMS}. */
type MockProblem = (typeof MOCK_PROBLEMS)[keyof typeof MOCK_PROBLEMS];

/** Parameters of {@link problemResponse}. */
interface ProblemResponseParams {
  /** Problem to answer. */
  problem: MockProblem;
  /** Refused values, for a 422. */
  errors?: ProblemIssue[];
}

/**
 * Answers a problem as the API does (RFC 9457).
 *
 * @param params The problem and, for a 422, the refused values.
 * @returns The response.
 */
function problemResponse({ problem, errors }: ProblemResponseParams) {
  const { status, code, title } = problem;
  return HttpResponse.json(
    { type: `${PROBLEM_TYPE_BASE}${code}`, title, status, ...(errors && { errors }) },
    { status, headers: { 'Content-Type': PROBLEM_MEDIA_TYPE } },
  );
}

/**
 * Reads the JSON body of a request, or nothing when it is not JSON.
 *
 * @param request Request received by a mock.
 * @returns The parsed body, or `undefined`.
 */
async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

/**
 * Mocks of the `/auth` routes, which behave as the API: the demo account signs in, a sign-up
 * creates an account, and the refresh token turns at each renewal, a replaced one closing every
 * session of its user. A request for a password reset link stores a new link instead of sending
 * an e-mail, and the demo account starts with one (`DEMO_RESET_TOKEN`); a link serves once, never
 * expires, and closes every session of its account. The cookie lives in the state of the mocks
 * (`mockAuthState`). The mocks count no attempts, so they never answer 429.
 */
export const authHandlers = [
  http.post(apiUrl('/auth/signup'), async ({ request }) => {
    const body = await readJson(request);
    const errors = findSignupIssues(body);
    if (errors.length > 0) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidRequest, errors });
    }
    const account = toMockAccount(body);
    const isTaken = findMockAccount({ state: mockAuthState, email: account.email }) !== undefined;
    if (isTaken) {
      return problemResponse({ problem: MOCK_PROBLEMS.emailTaken });
    }
    mockAuthState.accounts.push(account);
    const session = openMockSession({ state: mockAuthState, account, persistent: false });
    return HttpResponse.json(session, { status: CREATED_STATUS });
  }),

  http.post(apiUrl('/auth/login'), async ({ request }) => {
    const body = await readJson(request);
    const errors = findLoginIssues(body);
    if (errors.length > 0) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidRequest, errors });
    }
    const { email, password, remember } = readBodyMembers(body);
    const account = findMockAccount({
      state: mockAuthState,
      email: String(email),
      password: String(password),
    });
    if (!account) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidCredentials });
    }
    const persistent = remember === true;
    return HttpResponse.json(openMockSession({ state: mockAuthState, account, persistent }));
  }),

  http.post(apiUrl('/auth/refresh'), () => {
    const session = renewMockSession(mockAuthState);
    return session
      ? HttpResponse.json(session)
      : problemResponse({ problem: MOCK_PROBLEMS.invalidSession });
  }),

  http.post(apiUrl('/auth/logout'), () => {
    closeMockSession(mockAuthState);
    return new HttpResponse(null, { status: NO_CONTENT_STATUS });
  }),

  http.post(apiUrl('/auth/password-reset'), async ({ request }) => {
    const body = await readJson(request);
    const errors = findResetRequestIssues(body);
    if (errors.length > 0) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidRequest, errors });
    }
    const { email } = readBodyMembers(body);
    const account = findMockAccount({ state: mockAuthState, email: String(email) });
    if (account) {
      createMockResetLink({ state: mockAuthState, account });
    }
    return new HttpResponse(null, { status: ACCEPTED_STATUS });
  }),

  http.post(apiUrl('/auth/password-reset/check'), async ({ request }) => {
    const body = await readJson(request);
    const errors = findResetCheckIssues(body);
    if (errors.length > 0) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidRequest, errors });
    }
    const { token } = readBodyMembers(body);
    const account = findResetLinkAccount({ state: mockAuthState, token: String(token) });
    return account
      ? HttpResponse.json({ email: account.email })
      : problemResponse({ problem: MOCK_PROBLEMS.invalidResetLink });
  }),

  http.post(apiUrl('/auth/password-reset/confirm'), async ({ request }) => {
    const body = await readJson(request);
    const errors = findResetConfirmIssues(body);
    if (errors.length > 0) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidRequest, errors });
    }
    const { token, password } = readBodyMembers(body);
    const isReset = resetMockPassword({
      state: mockAuthState,
      token: String(token),
      password: String(password),
    });
    return isReset
      ? new HttpResponse(null, { status: NO_CONTENT_STATUS })
      : problemResponse({ problem: MOCK_PROBLEMS.invalidResetLink });
  }),
];
