import type { ProblemIssue } from '../../api/types';
import { SLOTS_MAX_COUNT } from '../../features/accounts/constants/settings';
import { isSlot, normalizeSlots } from '../../features/accounts/utils/slots';
import { stripBlanks } from '../../features/auth/utils/rules';
import { findTextIssues, readBodyMembers } from '../auth/utils';
import { MOCK_ACCOUNT_TEXT_RULES } from './constants';
import type { MockAccountsState, MockSocialAccount } from './types';

/**
 * Tells whether the body gives a field, which the API then checks: neither left out nor `null`.
 *
 * @param value Member of the body, of any type.
 * @returns Whether the field is given.
 */
function isGiven(value: unknown): boolean {
  return value !== undefined && value !== null;
}

/**
 * Checks the slots of the body, as Pydantic does: a list of at most 12 times `HH:MM`, each refusal
 * on its index.
 *
 * @param value Member `slots` of the body, not left out.
 * @returns The refusals, empty when the slots are valid.
 */
function findSlotsIssues(value: unknown): ProblemIssue[] {
  if (!Array.isArray(value)) {
    return [{ field: 'slots', code: 'list_type' }];
  }
  if (value.length > SLOTS_MAX_COUNT) {
    return [{ field: 'slots', code: 'too_long' }];
  }
  return value.flatMap((slot: unknown, index): ProblemIssue[] => {
    const field = `slots.${String(index)}`;
    if (typeof slot !== 'string') {
      return [{ field, code: 'string_type' }];
    }
    return isSlot(slot) ? [] : [{ field, code: 'string_pattern_mismatch' }];
  });
}

/**
 * Checks the body of `PATCH /accounts/{account_id}` as the API does: each field may be left out
 * or `null`, and is otherwise a value that follows its rules.
 *
 * @param body Body sent, of any shape.
 * @returns The refused fields, empty when the body is valid.
 */
export function findAccountUpdateIssues(body: unknown): ProblemIssue[] {
  const members = readBodyMembers(body);
  const givenTextRules = Object.fromEntries(
    Object.entries(MOCK_ACCOUNT_TEXT_RULES).filter(([field]) => isGiven(members[field])),
  );
  const issues = findTextIssues({ members, rules: givenTextRules });
  if (isGiven(members.slots)) {
    issues.push(...findSlotsIssues(members.slots));
  }
  const isReviewRefused =
    isGiven(members.requires_review) && typeof members.requires_review !== 'boolean';
  if (isReviewRefused) {
    issues.push({ field: 'requires_review', code: 'bool_type' });
  }
  return issues;
}

/** Parameters of {@link updateMockAccount}. */
export interface UpdateMockAccountParams {
  /** State of the mocks of the accounts, which the change updates. */
  state: MockAccountsState;
  /** Id of the workspace of the admin. */
  workspaceId: string;
  /** Id of the account to change. */
  accountId: string;
  /** Body of the request, already checked by {@link findAccountUpdateIssues}. */
  body: unknown;
}

/**
 * Changes the name in Fanal and the settings of an account, as the API does: a field left out
 * keeps its value, the name and the signature lose their surrounding blanks, the slots come back
 * sorted, each once.
 *
 * @param params The state, the workspace, the account and the body.
 * @returns The account changed, or `undefined` when the workspace has no connected account of
 *   that id.
 */
export function updateMockAccount({
  state,
  workspaceId,
  accountId,
  body,
}: UpdateMockAccountParams): MockSocialAccount | undefined {
  const account = state.accounts.find(
    (candidate) =>
      candidate.id === accountId &&
      candidate.workspaceId === workspaceId &&
      candidate.status !== 'disconnected',
  );
  if (!account) {
    return undefined;
  }
  const members = readBodyMembers(body);
  const { display_name: name, slots, signature, requires_review: requiresReview } = members;
  if (typeof name === 'string') {
    account.display_name = stripBlanks(name);
  }
  const settings = { ...account.settings };
  if (Array.isArray(slots)) {
    settings.slots = normalizeSlots(slots);
  }
  if (typeof signature === 'string') {
    settings.signature = stripBlanks(signature);
  }
  if (typeof requiresReview === 'boolean') {
    settings.requires_review = requiresReview;
  }
  account.settings = settings;
  return account;
}
