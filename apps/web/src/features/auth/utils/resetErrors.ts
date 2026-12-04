import { ApiError } from '../../../api/ApiError';
import { getProblemCode } from '../../../api/problems';
import { NEW_PASSWORD_API_FIELDS, RESET_REQUEST_API_FIELDS } from '../constants/forms';
import {
  AUTH_PROBLEM_CODES,
  INVALID_RESET_LINK_ERROR,
  NEW_PASSWORD_PROBLEM_ERRORS,
  RESET_REQUEST_PROBLEM_ERRORS,
  RESET_TOKEN_FIELD,
} from '../constants/problems';
import type { FormError, NewPasswordField, ResetRequestField } from '../types';
import { getSubmitErrors } from './errors';

/**
 * Tells whether the API refused a password reset link: unknown, used, replaced or expired (400
 * `invalid-reset-link`), or a token it cannot even read (a 422 on `token`). Either way, the page
 * offers to ask for a new link.
 *
 * @param error Error of `checkPasswordResetLink` or `confirmPasswordReset`, of any kind.
 * @returns Whether the link no longer works.
 * @example isInvalidResetLinkError(new ApiError({ status: 400, problem })) // true
 */
export function isInvalidResetLinkError(error: unknown): boolean {
  if (!(error instanceof ApiError)) {
    return false;
  }
  const code = getProblemCode(error);
  if (code === AUTH_PROBLEM_CODES.invalidResetLink) {
    return true;
  }
  const isRefusedToken =
    code === AUTH_PROBLEM_CODES.invalidRequest &&
    (error.problem?.errors ?? []).some(({ field }) => field === RESET_TOKEN_FIELD);
  return isRefusedToken;
}

/**
 * Turns the error of a request for a password reset link into the errors to show: an incomplete
 * address on its field, the wait of a 429, or that the server does not answer.
 *
 * @param error Error of `requestPasswordReset`, of any kind.
 * @returns The errors, one at least.
 */
export function getResetRequestErrors(error: unknown): FormError<ResetRequestField>[] {
  return getSubmitErrors({
    error,
    apiFields: RESET_REQUEST_API_FIELDS,
    problemErrors: RESET_REQUEST_PROBLEM_ERRORS,
  });
}

/**
 * Turns the error of a new password into the errors to show: a refused password on its field, a
 * link that no longer works, or that the server does not answer.
 *
 * @param error Error of `confirmPasswordReset`, of any kind.
 * @returns The errors, one at least.
 */
export function getNewPasswordErrors(error: unknown): FormError<NewPasswordField>[] {
  if (isInvalidResetLinkError(error)) {
    return [INVALID_RESET_LINK_ERROR];
  }
  return getSubmitErrors({
    error,
    apiFields: NEW_PASSWORD_API_FIELDS,
    problemErrors: NEW_PASSWORD_PROBLEM_ERRORS,
  });
}
