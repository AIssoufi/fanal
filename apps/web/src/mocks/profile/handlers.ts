import { http, HttpResponse } from 'msw/http';

import { MOCK_DEMO_LOCKS, MOCK_PROBLEMS, NO_CONTENT_STATUS } from '../auth/constants';
import { problemResponse, readJson } from '../auth/responses';
import { mockAuthState } from '../auth/state';
import { isMockDemoVisitor } from '../auth/utils';
import { MOCK_TEAM_PROBLEMS } from '../team/constants';
import { mockTeamState } from '../team/state';
import { joinMockTeam } from '../team/utils';
import { apiUrl } from '../utils';
import { MOCK_DELETION_CONFIRMED_PAGE } from './constants';
import {
  checkMockIdentity,
  deleteMockAccount,
  findDeletionIssues,
  previewMockDeletion,
} from './deletion';
import {
  asksAnotherAddress,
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
 * its first one without a current password. Visiteur Démo, the shared account of the demo, keeps
 * its address, has no password and cannot be deleted (403 `demo-account-locked`). A missing or
 * unknown token answers 401, after which the app renews its session once. The mocks count no
 * attempts: a wrong current password never answers 429.
 *
 * They delete the account too, once its owner gave their password or confirmed with Google. There
 * is no Google: `POST /me/deletion/google` keeps the proof at once and answers the page where
 * Google would send the browser back, `/profil?suppression=confirme`.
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
    if (isMockDemoVisitor(account.email) && asksAnotherAddress({ account, body })) {
      return problemResponse({
        problem: MOCK_PROBLEMS.demoAccountLocked,
        detail: MOCK_DEMO_LOCKS.email,
      });
    }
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
      return problemResponse({
        problem: MOCK_PROBLEMS.demoAccountLocked,
        detail: MOCK_DEMO_LOCKS.password,
      });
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

  http.get(apiUrl('/me/deletion'), ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const { account } = caller;
    const members = joinMockTeam({ state: mockTeamState, account, now: Date.now() });
    return HttpResponse.json(previewMockDeletion({ account, members }));
  }),

  http.post(apiUrl('/me/deletion/google'), ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    if (isMockDemoVisitor(caller.account.email)) {
      return problemResponse({
        problem: MOCK_PROBLEMS.demoAccountLocked,
        detail: MOCK_DEMO_LOCKS.deletion,
      });
    }
    mockAuthState.deletionProof = { accountId: caller.account.id, provenAt: Date.now() };
    return HttpResponse.json({ authorize_url: MOCK_DELETION_CONFIRMED_PAGE });
  }),

  http.post(apiUrl('/me/deletion'), async ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const body = await readJson(request);
    const errors = findDeletionIssues(body);
    if (errors.length > 0) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidRequest, errors });
    }
    const { account } = caller;
    if (isMockDemoVisitor(account.email)) {
      return problemResponse({
        problem: MOCK_PROBLEMS.demoAccountLocked,
        detail: MOCK_DEMO_LOCKS.deletion,
      });
    }
    const now = Date.now();
    const refusal = checkMockIdentity({ state: mockAuthState, account, body, now });
    if (refusal) {
      return problemResponse({
        problem: MOCK_PROBLEMS[refusal.problem],
        errors: refusal.errors,
      });
    }
    const members = joinMockTeam({ state: mockTeamState, account, now });
    if (previewMockDeletion({ account, members }).is_only_admin) {
      return problemResponse({ problem: MOCK_TEAM_PROBLEMS.lastAdmin });
    }
    deleteMockAccount({ state: mockAuthState, team: mockTeamState, account });
    return new HttpResponse(null, { status: NO_CONTENT_STATUS });
  }),
];
