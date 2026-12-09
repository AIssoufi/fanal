import type { ProblemIssue } from '../../api/types';
import { DEFAULT_TIME_ZONE } from '../../constants/locale';
import { findNameIssue, stripBlanks } from '../../features/auth/utils/rules';
import type { MockAccount, MockGoogleSignUp } from './types';
import { findTextIssues, readBodyMembers } from './utils';

/** Code of the refusal of a sign-up with Google whose terms are not accepted, as the API. */
const TERMS_NOT_ACCEPTED_CODE = 'terms_not_accepted';

/** Code of a missing or blank name, as the API names it. */
const BLANK_NAME_CODE = 'blank_name';

/** Parameters of {@link findGoogleSignUpIssues}. */
export interface FindGoogleSignUpIssuesParams {
  /** Body sent to `POST /auth/google/signup`, of any shape. */
  body: unknown;
  /** Google account that waits for its sign-up, whose name the body may replace. */
  signUp: MockGoogleSignUp;
}

/**
 * Checks the body of the step of the sign-up with Google as the API does: the name of the
 * workspace, the acceptance of the terms, exactly `true`, a name when one is sent, and one when
 * Google gave none.
 *
 * @param params The body and the Google account.
 * @returns The refused fields, empty when the body is valid.
 */
export function findGoogleSignUpIssues({
  body,
  signUp,
}: FindGoogleSignUpIssuesParams): ProblemIssue[] {
  const members = readBodyMembers(body);
  const hasName = members.name !== undefined && members.name !== null;
  const nameIssues = hasName ? findTextIssues({ members, rules: { name: findNameIssue } }) : [];
  const issues = [
    ...nameIssues,
    ...findTextIssues({ members, rules: { workspace_name: findNameIssue } }),
  ];
  if (members.accept_terms !== true) {
    issues.push({ field: 'accept_terms', code: TERMS_NOT_ACCEPTED_CODE });
  }
  const lacksAnyName = signUp.name === null && !hasName;
  if (issues.length === 0 && lacksAnyName) {
    issues.push({ field: 'name', code: BLANK_NAME_CODE });
  }
  return issues;
}

/** Parameters of {@link toGoogleMockAccount}. */
export interface ToGoogleMockAccountParams {
  /** Valid body sent to `POST /auth/google/signup`. */
  body: unknown;
  /** Google account that waits for its sign-up. */
  signUp: MockGoogleSignUp;
}

/**
 * Builds the account of a sign-up with Google, as the API creates it: the address of Google,
 * its name or else the one of the body, no password, and a workspace of which the user is admin.
 *
 * @param params The valid body and the Google account.
 * @returns The new account.
 */
export function toGoogleMockAccount({ body, signUp }: ToGoogleMockAccountParams): MockAccount {
  const members = readBodyMembers(body);
  const typedName = typeof members.name === 'string' ? members.name : '';
  const workspaceName = typeof members.workspace_name === 'string' ? members.workspace_name : '';
  return {
    id: crypto.randomUUID(),
    email: signUp.email,
    name: stripBlanks(signUp.name ?? typedName),
    password: '',
    timeZone: DEFAULT_TIME_ZONE,
    passwordChangedAt: new Date().toISOString(),
    workspace: {
      id: crypto.randomUUID(),
      name: stripBlanks(workspaceName),
      role: 'admin',
      requires_review: false,
    },
  };
}
