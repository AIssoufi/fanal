import { http, HttpResponse } from 'msw/http';

import { CREATED_STATUS, MOCK_DEMO_LOCKS, MOCK_PROBLEMS } from '../auth/constants';
import { problemResponse, readJson } from '../auth/responses';
import { mockAuthState } from '../auth/state';
import { findMockAccount, isMockDemoVisitor, openMockSession } from '../auth/utils';
import { findMockCaller } from '../profile/utils';
import { apiUrl } from '../utils';
import { ACCEPTED_STATUS, MOCK_TEAM_PROBLEMS } from './constants';
import {
  acceptMockInvitation,
  findAcceptIssues,
  findInvitationTokenIssues,
  findOpenMockInvitation,
  toInvitationPreview,
} from './invitations';
import { mockTeamState } from './state';
import {
  addMockInvitation,
  findInvitationConflict,
  joinMockTeam,
  leavesNoAdmin,
  readMockInvitation,
  readMockMemberChanges,
  reviewOf,
  toMemberResponse,
} from './utils';

/** Problems of the conflicts of an invitation, by conflict. */
const CONFLICT_PROBLEMS = {
  'already-member': MOCK_TEAM_PROBLEMS.alreadyMember,
  'member-elsewhere': MOCK_TEAM_PROBLEMS.memberElsewhere,
} as const;

/**
 * Mocks of the team routes, which behave as the API for the workspace of the access token:
 * Maison Lumen holds the team of the Accounts mockup, any other workspace the account that calls
 * alone. A missing or unknown token answers 401; only an admin changes a member or invites one,
 * never the shared demo account (403 `demo-account-locked`, whatever its role), the workspace
 * keeps an admin, and an account works in one workspace only. The invitations send
 * no e-mail: their link opens `/invitation?jeton=` with the token kept in the state, as those of
 * the demo, `mock-invitation-demo` and `mock-invitation-lecteur`. A viewer's request of the
 * editor role names the first admin of the team, sends no e-mail, and counts no attempts.
 */
export const teamHandlers = [
  http.post(apiUrl('/access-requests'), ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    if (caller.account.workspace.role !== 'viewer') {
      return problemResponse({ problem: MOCK_TEAM_PROBLEMS.accessNotNeeded });
    }
    const members = joinMockTeam({
      state: mockTeamState,
      account: caller.account,
      now: Date.now(),
    });
    const admin = members.find(({ role }) => role === 'admin');
    if (!admin) {
      return problemResponse({ problem: MOCK_TEAM_PROBLEMS.noAdmin });
    }
    return HttpResponse.json({ admin_name: admin.name }, { status: ACCEPTED_STATUS });
  }),

  http.get(apiUrl('/members'), ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const members = joinMockTeam({
      state: mockTeamState,
      account: caller.account,
      now: Date.now(),
    });
    return HttpResponse.json({ items: members.map(toMemberResponse) });
  }),

  http.patch(apiUrl('/members/{user_id}'), async ({ request, params }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    if (isMockDemoVisitor(caller.account.email)) {
      return problemResponse({
        problem: MOCK_PROBLEMS.demoAccountLocked,
        detail: MOCK_DEMO_LOCKS.memberChange,
      });
    }
    if (caller.account.workspace.role !== 'admin') {
      return problemResponse({ problem: MOCK_TEAM_PROBLEMS.roleNotAllowed });
    }
    const members = joinMockTeam({
      state: mockTeamState,
      account: caller.account,
      now: Date.now(),
    });
    const member = members.find(({ user_id: userId }) => userId === params.user_id);
    if (!member) {
      return problemResponse({ problem: MOCK_TEAM_PROBLEMS.memberNotFound });
    }
    const reading = readMockMemberChanges(await readJson(request));
    if (reading.issues) {
      return problemResponse({
        problem: MOCK_TEAM_PROBLEMS.invalidRequest,
        errors: reading.issues,
      });
    }
    const role = reading.changes.role ?? member.role;
    if (leavesNoAdmin({ members, member, role })) {
      return problemResponse({ problem: MOCK_TEAM_PROBLEMS.lastAdmin });
    }
    const requiresReview = reading.changes.requiresReview ?? member.requires_review;
    member.role = role;
    member.requires_review = reviewOf({ role, requiresReview });
    const account = mockAuthState.accounts.find(({ id }) => id === member.user_id);
    if (account) {
      account.workspace.role = role;
    }
    return HttpResponse.json(toMemberResponse(member));
  }),

  http.post(apiUrl('/invitations'), async ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    if (isMockDemoVisitor(caller.account.email)) {
      return problemResponse({
        problem: MOCK_PROBLEMS.demoAccountLocked,
        detail: MOCK_DEMO_LOCKS.invitation,
      });
    }
    const { workspace } = caller.account;
    if (workspace.role !== 'admin') {
      return problemResponse({ problem: MOCK_TEAM_PROBLEMS.roleNotAllowed });
    }
    const reading = readMockInvitation(await readJson(request));
    if (reading.issues) {
      return problemResponse({
        problem: MOCK_TEAM_PROBLEMS.invalidRequest,
        errors: reading.issues,
      });
    }
    const now = Date.now();
    const members = joinMockTeam({ state: mockTeamState, account: caller.account, now });
    const conflict = findInvitationConflict({
      authState: mockAuthState,
      members,
      email: reading.request.email,
    });
    if (conflict) {
      return problemResponse({ problem: CONFLICT_PROBLEMS[conflict] });
    }
    const invitation = addMockInvitation({
      state: mockTeamState,
      workspace,
      invitedBy: caller.account.name,
      request: reading.request,
      now,
    });
    return HttpResponse.json(invitation, { status: CREATED_STATUS });
  }),

  http.get(apiUrl('/invitations/{token}'), ({ params }) => {
    const token = String(params.token);
    const errors = findInvitationTokenIssues(token);
    if (errors.length > 0) {
      return problemResponse({ problem: MOCK_TEAM_PROBLEMS.invalidRequest, errors });
    }
    const invitation = findOpenMockInvitation({ state: mockTeamState, token, now: Date.now() });
    if (!invitation) {
      return problemResponse({ problem: MOCK_TEAM_PROBLEMS.invitationNotFound });
    }
    return HttpResponse.json(toInvitationPreview({ invitation, authState: mockAuthState }));
  }),

  http.post(apiUrl('/invitations/{token}/accept'), async ({ request, params }) => {
    const token = String(params.token);
    const tokenErrors = findInvitationTokenIssues(token);
    if (tokenErrors.length > 0) {
      return problemResponse({ problem: MOCK_TEAM_PROBLEMS.invalidRequest, errors: tokenErrors });
    }
    const now = Date.now();
    const invitation = findOpenMockInvitation({ state: mockTeamState, token, now });
    if (!invitation) {
      return problemResponse({ problem: MOCK_TEAM_PROBLEMS.invitationNotFound });
    }
    const body = await readJson(request);
    const hasAccount =
      findMockAccount({ state: mockAuthState, email: invitation.email }) !== undefined;
    const errors = findAcceptIssues({ body, hasAccount });
    if (errors.length > 0) {
      return problemResponse({ problem: MOCK_TEAM_PROBLEMS.invalidRequest, errors });
    }
    const acceptance = acceptMockInvitation({
      teamState: mockTeamState,
      authState: mockAuthState,
      invitation,
      body,
      now,
    });
    if (acceptance.problem) {
      return problemResponse({ problem: acceptance.problem });
    }
    const session = openMockSession({
      state: mockAuthState,
      account: acceptance.account,
      persistent: false,
    });
    return HttpResponse.json(session);
  }),
];
