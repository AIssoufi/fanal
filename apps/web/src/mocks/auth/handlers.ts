import { http, HttpResponse } from 'msw/http';

import { DASHBOARD_PATH } from '../../router/constants';
import { isReturnPath } from '../../router/utils/returnPath';
import { apiUrl } from '../utils';
import {
  ACCEPTED_STATUS,
  CREATED_STATUS,
  DEMO_ACCOUNT,
  DEMO_VISITOR,
  MOCK_PROBLEMS,
  NO_CONTENT_STATUS,
} from './constants';
import { findGoogleSignUpIssues, toGoogleMockAccount } from './googleSignUp';
import {
  createMockResetLink,
  findResetCheckIssues,
  findResetConfirmIssues,
  findResetLinkAccount,
  findResetRequestIssues,
  resetMockPassword,
} from './passwordReset';
import { problemResponse, readJson } from './responses';
import { mockAuthState } from './state';
import {
  closeMockSession,
  findLoginIssues,
  findSignupIssues,
  findMockAccount,
  isMockDemoVisitor,
  openMockSession,
  readBodyMembers,
  renewMockSession,
  toGoogleFailurePage,
  toMockAccount,
} from './utils';

/**
 * Mocks of the `/auth` routes, which behave as the API: the demo account signs in, a sign-up
 * creates an account, and the refresh token turns at each renewal, a replaced one closing every
 * session of its user. A request for a password reset link stores a new link instead of sending
 * an e-mail, and the demo account starts with one (`DEMO_RESET_TOKEN`); a link serves once, never
 * expires, and closes every session of its account. There is no Google: « Continuer avec Google »
 * signs the demo account in at once and answers the page to come back to, which opens in the app;
 * from the session expired dialog, which names an account, it signs that account in, or answers
 * the sign-in page with `echec=erreur` when no account may sign in at that address. A Google account without an account of Fanal waits for its sign-up from the start
 * (`MOCK_GOOGLE_SIGN_UP`), which `/inscription/google` opens; creating its account ends it.
 * The cookie lives in the state of the mocks (`mockAuthState`). The mocks count no attempts, so
 * they never answer 429.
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

  http.post(apiUrl('/auth/demo'), () => {
    const visitor = findMockAccount({ state: mockAuthState, email: DEMO_VISITOR.email });
    if (!visitor) {
      return problemResponse({ problem: MOCK_PROBLEMS.demoUnavailable });
    }
    return HttpResponse.json(
      openMockSession({ state: mockAuthState, account: visitor, persistent: false }),
    );
  }),

  http.post(apiUrl('/auth/google'), async ({ request }) => {
    const { remember, return_path: returnPath, email } = readBodyMembers(await readJson(request));
    // The session expired dialog names the account that signs in again; any other start picks
    // the demo account.
    const signsAccountInAgain = typeof email === 'string';
    const account = findMockAccount({
      state: mockAuthState,
      email: signsAccountInAgain ? email : DEMO_ACCOUNT.email,
    });
    if (!account && !signsAccountInAgain) {
      return problemResponse({ problem: MOCK_PROBLEMS.googleSignInUnavailable });
    }
    // As the API, which never signs the shared demo account in with Google.
    const canSignIn = account !== undefined && !isMockDemoVisitor(account.email);
    if (!canSignIn) {
      return HttpResponse.json({ authorize_url: toGoogleFailurePage(returnPath) });
    }
    openMockSession({ state: mockAuthState, account, persistent: remember === true });
    // As the API, which sends the browser to the dashboard for any page that would leave the app.
    const page = isReturnPath(returnPath) ? returnPath : DASHBOARD_PATH;
    return HttpResponse.json({ authorize_url: page });
  }),

  http.get(apiUrl('/auth/google/signup'), () => {
    const signUp = mockAuthState.googleSignUp;
    return signUp
      ? HttpResponse.json({ email: signUp.email, name: signUp.name })
      : problemResponse({ problem: MOCK_PROBLEMS.googleSignUpExpired });
  }),

  http.post(apiUrl('/auth/google/signup'), async ({ request }) => {
    const signUp = mockAuthState.googleSignUp;
    if (!signUp) {
      return problemResponse({ problem: MOCK_PROBLEMS.googleSignUpExpired });
    }
    const body = await readJson(request);
    const errors = findGoogleSignUpIssues({ body, signUp });
    if (errors.length > 0) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidRequest, errors });
    }
    const isTaken = findMockAccount({ state: mockAuthState, email: signUp.email }) !== undefined;
    if (isTaken) {
      return problemResponse({ problem: MOCK_PROBLEMS.emailTaken });
    }
    const account = toGoogleMockAccount({ body, signUp });
    mockAuthState.accounts.push(account);
    mockAuthState.googleSignUp = undefined;
    const session = openMockSession({ state: mockAuthState, account, persistent: false });
    return HttpResponse.json(session, { status: CREATED_STATUS });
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
