import type { InvitationPreviewResponse, ProblemIssue } from '../../api/types';
import { DEFAULT_TIME_ZONE } from '../../constants/locale';
import {
  countCharacters,
  findLoginPasswordIssue,
  findNameIssue,
  findNewPasswordIssue,
  stripBlanks,
} from '../../features/auth/utils/rules';
import { DEMO_ACCOUNT, MOCK_PROBLEMS } from '../auth/constants';
import type { MockProblem } from '../auth/responses';
import type { MockAccount, MockAuthState } from '../auth/types';
import { findMockAccount, findTextIssues, readBodyMembers } from '../auth/utils';
import {
  DEMO_INVITATION,
  DEMO_VIEWER_INVITATION,
  INVITATION_TOKEN_MAX_LENGTH,
  MOCK_INVITATION_LIFETIME_MS,
  MOCK_TEAM_PROBLEMS,
} from './constants';
import type { MockInvitation, MockTeamState } from './types';

/**
 * Creates the invitations that the mocks start with, pending for 7 days from now: the one of the
 * demo, then the one of a viewer (`DEMO_VIEWER_INVITATION`).
 *
 * @param now Time the mocks start, in milliseconds since the epoch.
 * @returns The invitations.
 */
export function createDemoInvitations(now: number): MockInvitation[] {
  const viewer: MockInvitation = {
    ...createDemoInvitation(now),
    email: DEMO_VIEWER_INVITATION.email,
    role: DEMO_VIEWER_INVITATION.role,
    requiresReview: DEMO_VIEWER_INVITATION.requiresReview,
    token: DEMO_VIEWER_INVITATION.token,
  };
  return [createDemoInvitation(now), viewer];
}

/**
 * Creates the invitation of the demo, pending for 7 days from now: Camille Roux invites
 * lea@maisonlumen.fr to Maison Lumen (`DEMO_INVITATION`).
 *
 * @param now Time the mocks start, in milliseconds since the epoch.
 * @returns The invitation.
 */
export function createDemoInvitation(now: number): MockInvitation {
  return {
    workspaceId: DEMO_ACCOUNT.workspace.id,
    email: DEMO_INVITATION.email,
    role: DEMO_INVITATION.role,
    requiresReview: DEMO_INVITATION.requiresReview,
    expiresAt: new Date(now + MOCK_INVITATION_LIFETIME_MS).toISOString(),
    token: DEMO_INVITATION.token,
    workspaceName: DEMO_ACCOUNT.workspace.name,
    invitedBy: DEMO_ACCOUNT.name,
    isAccepted: false,
  };
}

/**
 * Checks the token of the address of an invitation route as the API does: 64 characters at most.
 *
 * @param token Token of the address.
 * @returns The refused token, as the `errors` of a 422, or none.
 */
export function findInvitationTokenIssues(token: string): ProblemIssue[] {
  const isTooLong = countCharacters(token) > INVITATION_TOKEN_MAX_LENGTH;
  return isTooLong ? [{ field: 'token', code: 'string_too_long' }] : [];
}

/** Parameters of {@link findOpenMockInvitation}. */
export interface FindOpenMockInvitationParams {
  /** State of the team mocks. */
  state: MockTeamState;
  /** Token of the link. */
  token: string;
  /** Time of the call, in milliseconds since the epoch. */
  now: number;
}

/**
 * Finds the invitation of a link that still works: neither replaced, accepted nor expired.
 *
 * @param params The state, the token and the time.
 * @returns The invitation, or `undefined`, which the API answers with 404.
 */
export function findOpenMockInvitation({
  state,
  token,
  now,
}: FindOpenMockInvitationParams): MockInvitation | undefined {
  return state.invitations.find((invitation) => {
    const isSameLink = invitation.token === token;
    const isOpen = !invitation.isAccepted && Date.parse(invitation.expiresAt) > now;
    return isSameLink && isOpen;
  });
}

/** Parameters of {@link toInvitationPreview}. */
export interface ToInvitationPreviewParams {
  /** Invitation of the link. */
  invitation: MockInvitation;
  /** State of the authentication mocks, whose accounts may use the address. */
  authState: MockAuthState;
}

/**
 * Returns what the page of the link shows, as `GET /invitations/{token}` answers it.
 *
 * @param params The invitation and the accounts.
 * @returns The address, the workspace, who invites, the role with its review, until when the
 *   link works, and whether the address has an account.
 */
export function toInvitationPreview({
  invitation,
  authState,
}: ToInvitationPreviewParams): InvitationPreviewResponse {
  return {
    email: invitation.email,
    workspace_name: invitation.workspaceName,
    invited_by: invitation.invitedBy,
    role: invitation.role,
    requires_review: invitation.requiresReview,
    expires_at: invitation.expiresAt,
    has_account: findMockAccount({ state: authState, email: invitation.email }) !== undefined,
  };
}

/**
 * Finds the rule that the name of a new account breaks, as the acceptance of the API checks it:
 * without a shortest length, an empty name is blank.
 *
 * @param name Name as sent.
 * @returns The rule broken, or `undefined` when the name is valid.
 * @example findAcceptNameIssue('') // "blank_name"
 */
export function findAcceptNameIssue(name: string): string | undefined {
  const issue = findNameIssue(name);
  return issue === 'string_too_short' ? 'blank_name' : issue;
}

/** Parameters of {@link findAcceptIssues}. */
export interface FindAcceptIssuesParams {
  /** Body sent to `POST /invitations/{token}/accept`, of any shape. */
  body: unknown;
  /** Whether the address has an account, which then sends its password alone. */
  hasAccount: boolean;
}

/**
 * Checks the body of an acceptance as the API does: a password for an account; for a new one, a
 * name, blank when left out, and a password with the rules of the sign-up.
 *
 * @param params The body and whether the address has an account.
 * @returns The refused fields, empty when the body is valid.
 */
export function findAcceptIssues({ body, hasAccount }: FindAcceptIssuesParams): ProblemIssue[] {
  const members = readBodyMembers(body);
  if (hasAccount) {
    return findTextIssues({ members, rules: { password: findLoginPasswordIssue } });
  }
  return findTextIssues({
    members: { ...members, name: members.name ?? '' },
    rules: { name: findAcceptNameIssue, password: findNewPasswordIssue },
  });
}

/** Parameters of {@link acceptMockInvitation}. */
export interface AcceptMockInvitationParams {
  /** State of the team mocks, which the new member joins. */
  teamState: MockTeamState;
  /** State of the authentication mocks, which a new account joins. */
  authState: MockAuthState;
  /** Invitation of the link, still open. */
  invitation: MockInvitation;
  /** Body of the acceptance, already checked by {@link findAcceptIssues}. */
  body: unknown;
  /** Time of the call, in milliseconds since the epoch. */
  now: number;
}

/** What {@link acceptMockInvitation} gives: the account of the new member, or a problem. */
export type MockAcceptance =
  { account: MockAccount; problem?: undefined } | { account?: undefined; problem: MockProblem };

/**
 * Accepts an invitation as the API does. A new address creates its account in the workspace of
 * the invitation; the address of an account gives its password, then meets a conflict, since an
 * account of the mocks always works in a workspace. The new member joins the team with the role
 * and the review of the invitation, which then serves no more.
 *
 * @param params The states, the invitation, the body and the time.
 * @returns The account of the new member, or the problem to answer.
 */
export function acceptMockInvitation({
  teamState,
  authState,
  invitation,
  body,
  now,
}: AcceptMockInvitationParams): MockAcceptance {
  const { name, password } = readBodyMembers(body);
  const existing = findMockAccount({ state: authState, email: invitation.email });
  if (existing) {
    if (existing.password !== password) {
      return { problem: MOCK_PROBLEMS.invalidCredentials };
    }
    const isSameWorkspace = existing.workspace.id === invitation.workspaceId;
    return {
      problem: isSameWorkspace
        ? MOCK_TEAM_PROBLEMS.alreadyMember
        : MOCK_TEAM_PROBLEMS.memberElsewhere,
    };
  }
  const joinedAt = new Date(now).toISOString();
  const account: MockAccount = {
    id: crypto.randomUUID(),
    email: invitation.email,
    name: stripBlanks(String(name)),
    password: String(password),
    timeZone: DEFAULT_TIME_ZONE,
    passwordChangedAt: joinedAt,
    workspace: {
      id: invitation.workspaceId,
      name: invitation.workspaceName,
      role: invitation.role,
      requires_review: invitation.role === 'editor' && invitation.requiresReview,
    },
  };
  authState.accounts.push(account);
  teamState.members.push({
    workspaceId: invitation.workspaceId,
    user_id: account.id,
    name: account.name,
    email: account.email,
    role: invitation.role,
    requires_review: invitation.requiresReview,
    joined_at: joinedAt,
  });
  invitation.isAccepted = true;
  return { account };
}
