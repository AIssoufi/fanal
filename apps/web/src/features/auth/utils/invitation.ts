import { ApiError } from '../../../api/ApiError';
import { getProblemCode } from '../../../api/problems';
import type { InvitationAcceptRequest } from '../../../api/types';
import { INVITATION_API_FIELDS, INVITATION_FIELD_ORDER } from '../constants/forms';
import {
  AUTH_PROBLEM_CODES,
  INVITATION_PROBLEM_ERRORS,
  INVITATION_TOKEN_FIELD,
} from '../constants/problems';
import { accountMemberSchema, newMemberSchema } from '../schemas';
import type { FormError, InvitationField, InvitationFormValues } from '../types';
import { getSubmitErrors } from './errors';
import { findBlocker } from './forms';
import { stripBlanks } from './rules';

/** Parameters of {@link getInvitationBlocker} and {@link toAcceptInvitationRequest}. */
export interface InvitationValuesParams {
  /** Values of the form, as typed. */
  values: InvitationFormValues;
  /** Whether the address has an account, which then gives its password alone. */
  hasAccount: boolean;
}

/**
 * Tells what keeps the form of an invitation from being sent, as the line under the disabled
 * button of the Signup mockup: the first field that breaks a rule, in the order of the form (the
 * name, the password, then the terms). The address of an account only needs its password.
 *
 * @param params The values and whether the address has an account.
 * @returns The message of the first broken rule, or `undefined` when the form can be sent.
 * @example getInvitationBlocker({ values: INVITATION_DEFAULT_VALUES, hasAccount: false }) // "Renseignez votre nom."
 */
export function getInvitationBlocker({
  values,
  hasAccount,
}: InvitationValuesParams): string | undefined {
  const schema = hasAccount ? accountMemberSchema : newMemberSchema;
  const result = schema.safeParse(values);
  if (result.success) {
    return undefined;
  }
  return findBlocker({ issues: result.error.issues, order: INVITATION_FIELD_ORDER });
}

/**
 * Turns the values of the form of an invitation into the body of
 * `POST /invitations/{token}/accept`: the password alone for the address of an account; the name
 * without its surrounding blanks and the password for a new one. The box of the terms stays in the
 * form: the API does not receive it.
 *
 * @param params The values and whether the address has an account.
 * @returns The body to send.
 */
export function toAcceptInvitationRequest({
  values,
  hasAccount,
}: InvitationValuesParams): InvitationAcceptRequest {
  if (hasAccount) {
    return { password: values.password };
  }
  return { name: stripBlanks(values.name), password: values.password };
}

/**
 * Tells whether the API refused the link of an invitation: unknown, replaced, accepted or expired
 * (404 `invitation-not-found`), or a token it cannot even read (a 422 on `token`). Either way, the
 * page tells that the link no longer works.
 *
 * @param error Error of `readInvitation` or `acceptInvitation`, of any kind.
 * @returns Whether the link no longer works.
 * @example isInvalidInvitationError(new ApiError({ status: 404, problem })) // true
 */
export function isInvalidInvitationError(error: unknown): boolean {
  if (!(error instanceof ApiError)) {
    return false;
  }
  const code = getProblemCode(error);
  if (code === AUTH_PROBLEM_CODES.invitationNotFound) {
    return true;
  }
  const isRefusedToken =
    code === AUTH_PROBLEM_CODES.invalidRequest &&
    (error.problem?.errors ?? []).some(({ field }) => field === INVITATION_TOKEN_FIELD);
  return isRefusedToken;
}

/**
 * Turns the error of an acceptance into the errors to show: the refused name or password, a wrong
 * password, an account of a workspace already, the wait of a 429, or that the server does not
 * answer.
 *
 * @param error Error of `acceptInvitation`, of any kind.
 * @returns The errors, one at least: of a field, or of the whole form.
 */
export function getInvitationErrors(error: unknown): FormError<InvitationField>[] {
  return getSubmitErrors({
    error,
    apiFields: INVITATION_API_FIELDS,
    problemErrors: INVITATION_PROBLEM_ERRORS,
  });
}
