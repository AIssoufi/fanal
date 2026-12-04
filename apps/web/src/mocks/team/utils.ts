import type { InvitationResponse, MemberResponse, ProblemIssue, Role } from '../../api/types';
import { findNewEmailIssue } from '../../features/auth/utils/rules';
import type { MockAccount, MockAuthState } from '../auth/types';
import { findTextIssues, normalizeEmail, readBodyMembers } from '../auth/utils';
import {
  MOCK_INVITATION_LIFETIME_MS,
  MOCK_INVITATION_TOKEN_PREFIX,
  MOCK_MIN_ADMINS,
  MOCK_REVIEWED_ROLES,
  MOCK_ROLES,
} from './constants';
import type { MockInvitationRequest, MockMember, MockMemberChanges, MockTeamState } from './types';

/** Parameters of {@link joinMockTeam}. */
export interface JoinMockTeamParams {
  /** State of the team mocks. */
  state: MockTeamState;
  /** Account that calls a team route. */
  account: MockAccount;
  /** Time of the call, in milliseconds since the epoch. */
  now: number;
}

/**
 * Returns the members of the workspace of an account, the account included: an account that the
 * mocks signed up joins the team of its new workspace with its role at its first call, as the
 * sign-up of the API makes it a member.
 *
 * @param params The state, the account and the time.
 * @returns The members of the workspace, in the order they joined it, as stored.
 */
export function joinMockTeam({ state, account, now }: JoinMockTeamParams): MockMember[] {
  const workspaceId = account.workspace.id;
  const isMember = state.members.some(
    (member) => member.workspaceId === workspaceId && member.user_id === account.id,
  );
  if (!isMember) {
    state.members.push({
      workspaceId,
      user_id: account.id,
      name: account.name,
      email: account.email,
      role: account.workspace.role,
      requires_review: false,
      joined_at: new Date(now).toISOString(),
    });
  }
  return state.members.filter((member) => member.workspaceId === workspaceId);
}

/**
 * Returns a member as the API answers it, without the workspace that the mocks keep.
 *
 * @param member Member of the mocks.
 * @returns The member of the response.
 */
export function toMemberResponse(member: MockMember): MemberResponse {
  return {
    user_id: member.user_id,
    name: member.name,
    email: member.email,
    role: member.role,
    requires_review: member.requires_review,
    joined_at: member.joined_at,
  };
}

/**
 * Tells whether a value is a role of the API.
 *
 * @param value Member of a body, of any type.
 * @returns Whether it is `admin`, `editor` or `viewer`.
 */
export function isRole(value: unknown): value is Role {
  return MOCK_ROLES.some((role) => role === value);
}

/** Parameters of {@link reviewOf}. */
export interface ReviewOfParams {
  /** Role of the member. */
  role: Role;
  /** Review asked. */
  requiresReview: boolean;
}

/**
 * Applies the rule of the API: only the posts of an editor go through a review.
 *
 * @param params The role and the review asked.
 * @returns The review kept.
 * @example reviewOf({ role: 'admin', requiresReview: true }) // false
 */
export function reviewOf({ role, requiresReview }: ReviewOfParams): boolean {
  return requiresReview && MOCK_REVIEWED_ROLES.has(role);
}

/** What {@link readMockMemberChanges} reads of a body: the changes, or the refused fields. */
export type MockMemberChangesReading =
  | { changes: MockMemberChanges; issues?: undefined }
  | { changes?: undefined; issues: ProblemIssue[] };

/**
 * Reads the body of `PATCH /members/{user_id}` as the API does: each field may be left out or
 * `null`, and is otherwise a role or a boolean.
 *
 * @param body Body sent, of any shape.
 * @returns The changes, or the refused fields.
 */
export function readMockMemberChanges(body: unknown): MockMemberChangesReading {
  const { role, requires_review: requiresReview } = readBodyMembers(body);
  const issues: ProblemIssue[] = [];
  const isRoleLeftOut = role === undefined || role === null;
  const isReviewLeftOut = requiresReview === undefined || requiresReview === null;
  if (!isRoleLeftOut && !isRole(role)) {
    issues.push({ field: 'role', code: 'enum' });
  }
  if (!isReviewLeftOut && typeof requiresReview !== 'boolean') {
    issues.push({ field: 'requires_review', code: 'bool_type' });
  }
  if (issues.length > 0) {
    return { issues };
  }
  return {
    changes: {
      role: isRole(role) ? role : undefined,
      requiresReview: typeof requiresReview === 'boolean' ? requiresReview : undefined,
    },
  };
}

/** Parameters of {@link leavesNoAdmin}. */
export interface LeavesNoAdminParams {
  /** Members of the workspace. */
  members: readonly MockMember[];
  /** Member who changes. */
  member: MockMember;
  /** Role that the member gets. */
  role: Role;
}

/**
 * Tells whether a change of role would leave the workspace without an admin, which the API
 * refuses with 409 `last-admin`.
 *
 * @param params The members, the member who changes and their new role.
 * @returns Whether the member is the last admin and stops being one.
 */
export function leavesNoAdmin({ members, member, role }: LeavesNoAdminParams): boolean {
  const isLeavingAdmins = member.role === 'admin' && role !== 'admin';
  const admins = members.filter((other) => other.role === 'admin').length;
  return isLeavingAdmins && admins <= MOCK_MIN_ADMINS;
}

/** What {@link readMockInvitation} reads of a body: the invitation, or the refused fields. */
export type MockInvitationReading =
  | { request: MockInvitationRequest; issues?: undefined }
  | { request?: undefined; issues: ProblemIssue[] };

/**
 * Reads the body of `POST /invitations` as the API does: a complete address, a role, and an
 * optional boolean review.
 *
 * @param body Body sent, of any shape.
 * @returns The invitation, with the address in lowercase, or the refused fields.
 */
export function readMockInvitation(body: unknown): MockInvitationReading {
  const members = readBodyMembers(body);
  const { email, role, requires_review: requiresReview = false } = members;
  const issues = findTextIssues({ members, rules: { email: findNewEmailIssue } });
  if (!isRole(role)) {
    issues.push({ field: 'role', code: role === undefined ? 'missing' : 'enum' });
  }
  if (typeof requiresReview !== 'boolean') {
    issues.push({ field: 'requires_review', code: 'bool_type' });
  }
  const isValid =
    issues.length === 0 &&
    typeof email === 'string' &&
    isRole(role) &&
    typeof requiresReview === 'boolean';
  if (!isValid) {
    return { issues };
  }
  return { request: { email: normalizeEmail(email), role, requiresReview } };
}

/** Parameters of {@link findInvitationConflict}. */
export interface FindInvitationConflictParams {
  /** State of the authentication mocks, whose accounts may use the address. */
  authState: MockAuthState;
  /** Members of the workspace that invites. */
  members: readonly MockMember[];
  /** Address invited, normalized. */
  email: string;
}

/** Why the API refuses an address: a member of the workspace, or an account of another one. */
export type InvitationConflict = 'already-member' | 'member-elsewhere';

/**
 * Finds why the API would refuse to invite an address: an account works in one workspace only.
 *
 * @param params The accounts, the members and the address.
 * @returns The conflict, or `undefined` when the address may be invited.
 */
export function findInvitationConflict({
  authState,
  members,
  email,
}: FindInvitationConflictParams): InvitationConflict | undefined {
  if (members.some((member) => member.email === email)) {
    return 'already-member';
  }
  const hasAccount = authState.accounts.some((account) => account.email === email);
  return hasAccount ? 'member-elsewhere' : undefined;
}

/** Parameters of {@link addMockInvitation}. */
export interface AddMockInvitationParams {
  /** State of the team mocks. */
  state: MockTeamState;
  /** Workspace that invites, as the session of the admin gives it. */
  workspace: { id: string; name: string };
  /** Name of the admin who invites. */
  invitedBy: string;
  /** Invitation read from the body. */
  request: MockInvitationRequest;
  /** Time of the call, in milliseconds since the epoch. */
  now: number;
}

/**
 * Saves an invitation in place of the pending one of the same address to the same workspace, with
 * a new token for its link. The accepted ones stay, as a trace.
 *
 * @param params The state, the workspace, the invitation and the time.
 * @returns The invitation, as the API answers it.
 */
export function addMockInvitation({
  state,
  workspace,
  invitedBy,
  request,
  now,
}: AddMockInvitationParams): InvitationResponse {
  const requiresReview = reviewOf({ role: request.role, requiresReview: request.requiresReview });
  const expiresAt = new Date(now + MOCK_INVITATION_LIFETIME_MS).toISOString();
  state.invitations = state.invitations.filter((invitation) => {
    const isReplaced =
      !invitation.isAccepted &&
      invitation.workspaceId === workspace.id &&
      invitation.email === request.email;
    return !isReplaced;
  });
  state.invitations.push({
    workspaceId: workspace.id,
    email: request.email,
    role: request.role,
    requiresReview,
    expiresAt,
    token: `${MOCK_INVITATION_TOKEN_PREFIX}${crypto.randomUUID()}`,
    workspaceName: workspace.name,
    invitedBy,
    isAccepted: false,
  });
  return {
    email: request.email,
    role: request.role,
    requires_review: requiresReview,
    expires_at: expiresAt,
  };
}
