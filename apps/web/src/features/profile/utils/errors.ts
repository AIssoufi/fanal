import type { FormError } from '../../auth/types';
import { getSubmitErrors } from '../../auth/utils/errors';
import {
  PASSWORD_CHANGE_API_FIELDS,
  PASSWORD_CHANGE_PROBLEM_ERRORS,
  PROFILE_API_FIELDS,
  PROFILE_PROBLEM_ERRORS,
} from '../constants/forms';
import type { PasswordChangeField, ProfileField } from '../types';

/**
 * Turns the error of a change of the "Informations" card into the errors to show.
 *
 * @param error Error of `updateProfile`, of any kind.
 * @returns The errors, one at least: of a field, such as a taken address, or of the whole card.
 */
export function getProfileErrors(error: unknown): FormError<ProfileField>[] {
  return getSubmitErrors({
    error,
    apiFields: PROFILE_API_FIELDS,
    problemErrors: PROFILE_PROBLEM_ERRORS,
  });
}

/**
 * Turns the error of a change of password into the errors to show.
 *
 * @param error Error of `changePassword`, of any kind.
 * @returns The errors, one at least: of a field, such as a wrong current password, or of the
 *   whole form, such as the wait of a 429.
 */
export function getPasswordChangeErrors(error: unknown): FormError<PasswordChangeField>[] {
  return getSubmitErrors({
    error,
    apiFields: PASSWORD_CHANGE_API_FIELDS,
    problemErrors: PASSWORD_CHANGE_PROBLEM_ERRORS,
  });
}
