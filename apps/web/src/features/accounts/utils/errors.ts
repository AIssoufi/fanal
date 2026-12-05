import type { FormError } from '../../auth/types';
import { getSubmitErrors } from '../../auth/utils/errors';
import { ACCOUNT_SETTINGS_API_FIELDS, ACCOUNT_SETTINGS_PROBLEM_ERRORS } from '../constants/forms';
import type { AccountSettingsField } from '../types';

/**
 * Turns the error of a change of the settings of an account into the errors to show.
 *
 * @param error Error of `updateAccount`, of any kind.
 * @returns The errors, one at least: of a field, such as a signature too long, or of the whole
 *   form, such as an account disconnected meanwhile or a server that does not answer.
 */
export function getAccountSettingsErrors(error: unknown): FormError<AccountSettingsField>[] {
  return getSubmitErrors({
    error,
    apiFields: ACCOUNT_SETTINGS_API_FIELDS,
    problemErrors: ACCOUNT_SETTINGS_PROBLEM_ERRORS,
  });
}
