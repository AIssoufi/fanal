import type { DeletionPreviewResponse, ProblemIssue } from '../../api/types';
import { findLoginPasswordIssue } from '../../features/auth/utils/rules';
import type { MOCK_PROBLEMS } from '../auth/constants';
import type { MockAccount, MockAuthState } from '../auth/types';
import { closeEverySession, findTextIssues, hasMockPassword, readBodyMembers } from '../auth/utils';
import type { MockMember, MockTeamState } from '../team/types';
import { leavesNoAdmin } from '../team/utils';
import { MOCK_DELETION_PROOF_LIFETIME_MS, WRONG_PASSWORD_CODE } from './constants';
import { isMissingValue } from './utils';

/** Parameters of {@link previewMockDeletion}. */
export interface PreviewMockDeletionParams {
  /** Account that asks what its deletion removes. */
  account: MockAccount;
  /** Members of its workspace, the account included. */
  members: readonly MockMember[];
}

/**
 * Tells what the deletion of an account removes and leaves, as `GET /me/deletion` answers it.
 *
 * @param params The account and the members of its workspace.
 * @returns The workspace, its other members, and whether the account is its only admin.
 */
export function previewMockDeletion({
  account,
  members,
}: PreviewMockDeletionParams): DeletionPreviewResponse {
  const others = members.filter(({ user_id: id }) => id !== account.id);
  const member = members.find(({ user_id: id }) => id === account.id);
  const isLastAdmin = member !== undefined && leavesNoAdmin({ members, member, role: 'viewer' });
  return {
    workspace_name: account.workspace.name,
    other_members: others.length,
    is_only_admin: others.length > 0 && isLastAdmin,
  };
}

/**
 * Checks the body of `POST /me/deletion` as the API does: a password may be left out or `null`,
 * and otherwise follows the rules of the sign-in.
 *
 * @param body Body sent, of any shape.
 * @returns The refused fields, empty when the body is valid.
 */
export function findDeletionIssues(body: unknown): ProblemIssue[] {
  const members = readBodyMembers(body);
  if (isMissingValue(members.password)) {
    return [];
  }
  return findTextIssues({ members, rules: { password: findLoginPasswordIssue } });
}

/** Why the mocks refuse the proof of a user who deletes their account. */
export interface MockProofRefusal {
  /** Name of the problem, in `MOCK_PROBLEMS`. */
  problem: keyof typeof MOCK_PROBLEMS;
  /** Refused fields of the body, for a wrong password. */
  errors?: ProblemIssue[];
}

/** Parameters of {@link checkMockIdentity}. */
export interface CheckMockIdentityParams {
  /** State of the mocks, whose proof from Google serves once. */
  state: MockAuthState;
  /** Account to delete. */
  account: MockAccount;
  /** Body of `POST /me/deletion`, already checked by {@link findDeletionIssues}. */
  body: unknown;
  /** Time of the call, in milliseconds since the epoch. */
  now: number;
}

/**
 * Checks that the caller owns the account, as the API does: with their password when they give
 * one and have one, or else with the proof that Google left, valid for five minutes and once.
 *
 * @param params The state, the account, the body and the time.
 * @returns The refusal, or `undefined` once the caller proved who they are.
 */
export function checkMockIdentity({
  state,
  account,
  body,
  now,
}: CheckMockIdentityParams): MockProofRefusal | undefined {
  const { password } = readBodyMembers(body);
  const provesWithPassword = hasMockPassword(account) && !isMissingValue(password);
  if (provesWithPassword) {
    return password === account.password
      ? undefined
      : {
          problem: 'invalidRequest',
          errors: [{ field: 'password', code: WRONG_PASSWORD_CODE }],
        };
  }
  const proof = state.deletionProof;
  state.deletionProof = undefined;
  if (proof?.accountId !== account.id) {
    return { problem: 'googleProofMissing' };
  }
  const isExpired = now - proof.provenAt >= MOCK_DELETION_PROOF_LIFETIME_MS;
  return isExpired ? { problem: 'googleProofExpired' } : undefined;
}

/** Parameters of {@link deleteMockAccount}. */
export interface DeleteMockAccountParams {
  /** State of the accounts and the sessions. */
  state: MockAuthState;
  /** State of the teams. */
  team: MockTeamState;
  /** Account to delete. */
  account: MockAccount;
}

/**
 * Deletes an account as the API does: every session closes, its access tokens name nobody any
 * more, and it leaves its team. The posts of the mocks stay as they are written.
 *
 * @param params The states and the account.
 */
export function deleteMockAccount({ state, team, account }: DeleteMockAccountParams): void {
  closeEverySession({ state, accountId: account.id });
  state.accounts = state.accounts.filter(({ id }) => id !== account.id);
  state.cookie = undefined;
  state.deletionProof = undefined;
  team.members = team.members.filter(({ user_id: id }) => id !== account.id);
}
