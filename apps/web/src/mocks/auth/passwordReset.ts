import type { ProblemIssue } from '../../api/types';
import {
  countCharacters,
  findNewEmailIssue,
  findNewPasswordIssue,
} from '../../features/auth/utils/rules';
import { MOCK_RESET_TOKEN_PREFIX, RESET_TOKEN_MAX_LENGTH } from './constants';
import type { MockAccount, MockAuthState } from './types';
import { closeEverySession, findTextIssues, readBodyMembers } from './utils';

/**
 * Checks the token of a password reset link as the API does: present, and not longer than the
 * tokens it reads.
 *
 * @param token Token as sent.
 * @returns The rule broken, or `undefined` when the token can be looked up.
 * @example findResetTokenIssue('') // "string_too_short"
 */
export function findResetTokenIssue(token: string): string | undefined {
  const length = countCharacters(token);
  if (length === 0) {
    return 'string_too_short';
  }
  return length > RESET_TOKEN_MAX_LENGTH ? 'string_too_long' : undefined;
}

/**
 * Checks the body of a request for a password reset link as the API does: a complete address of
 * 320 characters at most.
 *
 * @param body Body sent to `POST /auth/password-reset`, of any shape.
 * @returns The refused fields, empty when the body is valid.
 */
export function findResetRequestIssues(body: unknown): ProblemIssue[] {
  return findTextIssues({ members: readBodyMembers(body), rules: { email: findNewEmailIssue } });
}

/**
 * Checks the body that reads a password reset link as the API does.
 *
 * @param body Body sent to `POST /auth/password-reset/check`, of any shape.
 * @returns The refused fields, empty when the body is valid.
 */
export function findResetCheckIssues(body: unknown): ProblemIssue[] {
  return findTextIssues({ members: readBodyMembers(body), rules: { token: findResetTokenIssue } });
}

/**
 * Checks the body that chooses a new password with a link as the API does: the token, then the
 * rules of a new password.
 *
 * @param body Body sent to `POST /auth/password-reset/confirm`, of any shape.
 * @returns The refused fields, empty when the body is valid.
 */
export function findResetConfirmIssues(body: unknown): ProblemIssue[] {
  return findTextIssues({
    members: readBodyMembers(body),
    rules: { token: findResetTokenIssue, password: findNewPasswordIssue },
  });
}

/** Parameters of {@link createMockResetLink}. */
export interface CreateMockResetLinkParams {
  /** State of the mocks, whose links change. */
  state: MockAuthState;
  /** Account whose password the link resets. */
  account: MockAccount;
}

/**
 * Hands out a new password reset link for an account, as the API does: it replaces the links of
 * the account that still work.
 *
 * @param params The state and the account.
 * @returns The token of the new link.
 */
export function createMockResetLink({ state, account }: CreateMockResetLinkParams): string {
  state.resetLinks.forEach((link) => {
    const isActiveLinkOfAccount = link.accountId === account.id && link.status === 'active';
    if (isActiveLinkOfAccount) {
      link.status = 'replaced';
    }
  });
  state.tokenCount += 1;
  const token = `${MOCK_RESET_TOKEN_PREFIX}${String(state.tokenCount)}`;
  state.resetLinks.set(token, { accountId: account.id, status: 'active' });
  return token;
}

/** Parameters of {@link findResetLinkAccount}. */
export interface FindResetLinkAccountParams {
  /** State of the mocks. */
  state: MockAuthState;
  /** Token of the link, as sent. */
  token: string;
}

/**
 * Finds the account of a password reset link that still works.
 *
 * @param params The state and the token.
 * @returns The account, or `undefined` for a link unknown, used or replaced.
 */
export function findResetLinkAccount({
  state,
  token,
}: FindResetLinkAccountParams): MockAccount | undefined {
  const link = state.resetLinks.get(token);
  if (link?.status !== 'active') {
    return undefined;
  }
  return state.accounts.find(({ id }) => id === link.accountId);
}

/** Parameters of {@link resetMockPassword}. */
export interface ResetMockPasswordParams {
  /** State of the mocks, whose account, links and sessions change. */
  state: MockAuthState;
  /** Token of the link, as sent. */
  token: string;
  /** New password, already checked by {@link findResetConfirmIssues}. */
  password: string;
}

/**
 * Chooses the new password of the account of a link, as the API does, chosen now: the link serves
 * once, the other links of the account stop working, and every session of the account closes.
 *
 * @param params The state, the token and the new password.
 * @returns Whether the password changed: `false` for a link unknown, used or replaced.
 */
export function resetMockPassword({ state, token, password }: ResetMockPasswordParams): boolean {
  const account = findResetLinkAccount({ state, token });
  if (!account) {
    return false;
  }
  account.password = password;
  account.passwordChangedAt = new Date().toISOString();
  state.resetLinks.forEach((link, linkToken) => {
    if (link.accountId === account.id) {
      link.status = linkToken === token ? 'used' : 'replaced';
    }
  });
  closeEverySession({ state, accountId: account.id });
  return true;
}
