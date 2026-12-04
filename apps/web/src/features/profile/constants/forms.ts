import { AUTH_MESSAGES, NEW_EMAIL_ISSUE_MESSAGES } from '../../auth/constants/messages';
import { AUTH_PROBLEM_CODES } from '../../auth/constants/problems';
import type { ApiFieldMessages, FormError } from '../../auth/types';
import type { PasswordChangeField, PasswordChangeFormValues, ProfileField } from '../types';
import {
  CURRENT_PASSWORD_ISSUE_MESSAGES,
  PROFILE_MESSAGES,
  PROFILE_NAME_ISSUE_MESSAGES,
  PROFILE_NEW_PASSWORD_ISSUE_MESSAGES,
} from './messages';

/**
 * Id of the form of the "Informations" card, which the "Enregistrer" button of the header sends
 * from outside it.
 */
export const PROFILE_FORM_ID = 'profile-information';

/**
 * Fields of the body of `PATCH /me` that a 422 of the API may name, with the field of the card
 * they mark and the message of each rule. The time zone is left out: the menu offers only time
 * zones that the API knows, and a refusal tells the whole form.
 */
export const PROFILE_API_FIELDS: Readonly<Record<string, ApiFieldMessages<ProfileField>>> = {
  name: {
    field: 'name',
    messages: PROFILE_NAME_ISSUE_MESSAGES,
    fallback: PROFILE_MESSAGES.nameMissing,
  },
  email: {
    field: 'email',
    messages: NEW_EMAIL_ISSUE_MESSAGES,
    fallback: AUTH_MESSAGES.emailIncomplete,
  },
};

/** Errors of the problems that only the "Informations" card meets, by their code. */
export const PROFILE_PROBLEM_ERRORS: Readonly<Record<string, FormError<ProfileField>>> = {
  [AUTH_PROBLEM_CODES.emailTaken]: { field: 'email', message: PROFILE_MESSAGES.emailTaken },
};

/**
 * Fields of the body of `POST /me/password` that a 422 of the API may name, with the field of the
 * form they mark and the message of each rule, a wrong current password included.
 */
export const PASSWORD_CHANGE_API_FIELDS: Readonly<
  Record<string, ApiFieldMessages<PasswordChangeField>>
> = {
  current_password: {
    field: 'currentPassword',
    messages: CURRENT_PASSWORD_ISSUE_MESSAGES,
    fallback: PROFILE_MESSAGES.wrongPassword,
  },
  new_password: {
    field: 'newPassword',
    messages: PROFILE_NEW_PASSWORD_ISSUE_MESSAGES,
    fallback: PROFILE_MESSAGES.newPasswordRules,
  },
};

/** Errors of the problems that only the form of a new password meets: none. */
export const PASSWORD_CHANGE_PROBLEM_ERRORS: Readonly<
  Record<string, FormError<PasswordChangeField>>
> = {};

/** Values of the form of a new password when it opens. */
export const PASSWORD_CHANGE_DEFAULT_VALUES: PasswordChangeFormValues = {
  currentPassword: '',
  newPassword: '',
};
