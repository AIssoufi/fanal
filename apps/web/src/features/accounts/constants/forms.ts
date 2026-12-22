import type { ApiFieldMessages, FormError, NameIssue } from '../../auth/types';
import type { AccountSettingsField, SignatureIssue } from '../types';

/** Codes of the problems of the accounts that the form of the settings meets. */
export const ACCOUNT_PROBLEM_CODES = {
  roleNotAllowed: 'role-not-allowed',
  accountNotFound: 'account-not-found',
} as const;

/** Errors of the form of the settings of an account, absent from the mockup. */
export const ACCOUNT_SETTINGS_MESSAGES = {
  /** The name is empty or blank. */
  nameMissing: 'Renseignez le nom affiché du compte.',
  /** The name is over `NAME_MAX_LENGTH` characters. */
  nameTooLong: 'Raccourcissez le nom\u00a0: 120 caractères au plus.',
  /** The signature is over `SIGNATURE_MAX_LENGTH` characters. */
  signatureTooLong: 'Raccourcissez la signature\u00a0: 200 caractères au plus.',
  /** The user is no longer an admin (403). */
  roleNotAllowed: 'Seuls les administrateurs peuvent changer les paramètres d’un compte.',
  /** The account was disconnected meanwhile (404). */
  accountNotFound: 'Ce compte n’est plus connecté à l’espace de travail.',
} as const;

/** Messages of the rules that the name of an account breaks. */
export const ACCOUNT_NAME_ISSUE_MESSAGES: Readonly<Record<NameIssue, string>> = {
  string_too_short: ACCOUNT_SETTINGS_MESSAGES.nameMissing,
  blank_name: ACCOUNT_SETTINGS_MESSAGES.nameMissing,
  string_too_long: ACCOUNT_SETTINGS_MESSAGES.nameTooLong,
};

/** Messages of the rules that the signature of an account breaks. */
export const SIGNATURE_ISSUE_MESSAGES: Readonly<Record<SignatureIssue, string>> = {
  string_too_long: ACCOUNT_SETTINGS_MESSAGES.signatureTooLong,
};

/**
 * Fields of the body of `PATCH /accounts/{account_id}` that a 422 of the API may name, with the
 * field of the form they mark and the message of each rule. The slots and the review are left
 * out: the form only sends valid ones, and a refusal tells the whole form.
 */
export const ACCOUNT_SETTINGS_API_FIELDS: Readonly<
  Record<string, ApiFieldMessages<AccountSettingsField>>
> = {
  display_name: {
    field: 'name',
    messages: ACCOUNT_NAME_ISSUE_MESSAGES,
    fallback: ACCOUNT_SETTINGS_MESSAGES.nameMissing,
  },
  signature: {
    field: 'signature',
    messages: SIGNATURE_ISSUE_MESSAGES,
    fallback: ACCOUNT_SETTINGS_MESSAGES.signatureTooLong,
  },
};

/** Errors of the problems that the form of the settings of an account meets, by their code. */
export const ACCOUNT_SETTINGS_PROBLEM_ERRORS: Readonly<
  Record<string, FormError<AccountSettingsField>>
> = {
  [ACCOUNT_PROBLEM_CODES.roleNotAllowed]: { message: ACCOUNT_SETTINGS_MESSAGES.roleNotAllowed },
  [ACCOUNT_PROBLEM_CODES.accountNotFound]: { message: ACCOUNT_SETTINGS_MESSAGES.accountNotFound },
};
