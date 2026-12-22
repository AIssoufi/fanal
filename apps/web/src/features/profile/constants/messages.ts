import { AUTH_MESSAGES } from '../../auth/constants/messages';
import type { NameIssue, NewPasswordIssue } from '../../auth/types';
import type { CurrentPasswordIssue } from '../types';

/** Texts of the errors of the profile forms, absent from the mockups and approved by Adam. */
export const PROFILE_MESSAGES = {
  /** The name is empty or blank. */
  nameMissing: 'Renseignez votre prénom et votre nom.',
  /** The name is over `NAME_MAX_LENGTH` characters. */
  nameTooLong: 'Raccourcissez votre nom\u00a0: 120 caractères au plus.',
  /** Another account uses the address (409). */
  emailTaken: 'Un autre compte utilise déjà cette adresse. Choisissez-en une autre.',
  /** The current password is empty. */
  currentPasswordMissing: 'Saisissez votre mot de passe actuel.',
  /** The API refused the current password (422 `wrong_password`). */
  wrongPassword: 'Mot de passe actuel incorrect.',
  /** The new password breaks a rule; the Profile mockup does not list the rules. */
  newPasswordRules:
    'Le mot de passe doit faire 8 caractères minimum, dont un chiffre et une majuscule.',
} as const;

/** Messages of the rules that the name of the profile breaks. */
export const PROFILE_NAME_ISSUE_MESSAGES: Readonly<Record<NameIssue, string>> = {
  string_too_short: PROFILE_MESSAGES.nameMissing,
  blank_name: PROFILE_MESSAGES.nameMissing,
  string_too_long: PROFILE_MESSAGES.nameTooLong,
};

/** Messages of the rules that the current password breaks, the API's included. */
export const CURRENT_PASSWORD_ISSUE_MESSAGES: Readonly<Record<CurrentPasswordIssue, string>> = {
  string_too_short: PROFILE_MESSAGES.currentPasswordMissing,
  string_too_long: AUTH_MESSAGES.passwordTooLong,
  wrong_password: PROFILE_MESSAGES.wrongPassword,
};

/** Messages of the rules that the new password of the profile breaks. */
export const PROFILE_NEW_PASSWORD_ISSUE_MESSAGES: Readonly<Record<NewPasswordIssue, string>> = {
  string_too_short: PROFILE_MESSAGES.newPasswordRules,
  password_rules: PROFILE_MESSAGES.newPasswordRules,
  string_too_long: AUTH_MESSAGES.passwordTooLong,
};
