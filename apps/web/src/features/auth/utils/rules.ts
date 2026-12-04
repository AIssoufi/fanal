import {
  CAPITAL_LETTER,
  COMPLETE_EMAIL,
  DIGIT,
  EMAIL_MAX_LENGTH,
  EMAIL_WITHOUT_DOMAIN_END,
  NAME_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_RULE_LABELS,
  SURROUNDING_BLANKS,
} from '../constants/rules';
import type {
  LoginEmailIssue,
  LoginPasswordIssue,
  NameIssue,
  NewEmailIssue,
  NewPasswordIssue,
  PasswordCheck,
  PasswordRuleState,
} from '../types';

/**
 * Counts the characters of a text as the API does (Python's `len`): an emoji counts once, where
 * `String.prototype.length` counts it twice.
 *
 * @param text Text to count.
 * @returns The number of characters (code points).
 * @example countCharacters('Café ☕') // 6
 */
export function countCharacters(text: string): number {
  return Array.from(text).length;
}

/**
 * Drops the blanks around a text, as the API does with the names and the addresses.
 *
 * @param text Text as typed.
 * @returns The text without its surrounding blanks.
 * @example stripBlanks('  Maison Lumen ') // "Maison Lumen"
 */
export function stripBlanks(text: string): string {
  return text.replace(SURROUNDING_BLANKS, '');
}

/**
 * Tells whether an address is complete, as the API checks it: a name, an at sign and a domain
 * with a dot, once its blanks are dropped.
 *
 * @param email Address as typed.
 * @returns Whether the address is complete.
 * @example isCompleteEmail('camille@maisonlumen') // false
 */
export function isCompleteEmail(email: string): boolean {
  return COMPLETE_EMAIL.test(stripBlanks(email).toLowerCase());
}

/**
 * Finds the rule that the name of a person or of a workspace breaks, in the order the API checks
 * them: the length as typed, then the blanks.
 *
 * @param name Name as typed.
 * @returns The rule broken, or `undefined` when the name is valid.
 * @example findNameIssue('   ') // "blank_name"
 */
export function findNameIssue(name: string): NameIssue | undefined {
  const length = countCharacters(name);
  if (length === 0) {
    return 'string_too_short';
  }
  if (length > NAME_MAX_LENGTH) {
    return 'string_too_long';
  }
  return stripBlanks(name) === '' ? 'blank_name' : undefined;
}

/**
 * Finds the rule that the address of a new account breaks, in the order the API checks them.
 *
 * @param email Address as typed.
 * @returns The rule broken, or `undefined` when the address is valid.
 * @example findNewEmailIssue('camille@maisonlumen') // "incomplete_email"
 */
export function findNewEmailIssue(email: string): NewEmailIssue | undefined {
  if (countCharacters(email) > EMAIL_MAX_LENGTH) {
    return 'string_too_long';
  }
  return isCompleteEmail(email) ? undefined : 'incomplete_email';
}

/**
 * Lists whether a new password follows each rule of the checklist of the Signup mockup.
 *
 * @param password Password as typed.
 * @returns One check per rule, in the order of the mockup.
 */
export function getPasswordChecks(password: string): PasswordCheck[] {
  const isMet = {
    minLength: countCharacters(password) >= PASSWORD_MIN_LENGTH,
    digit: DIGIT.test(password),
    capital: CAPITAL_LETTER.test(password),
  };
  return (Object.keys(PASSWORD_RULE_LABELS) as (keyof typeof PASSWORD_RULE_LABELS)[]).map(
    (rule) => ({ rule, label: PASSWORD_RULE_LABELS[rule], isMet: isMet[rule] }),
  );
}

/**
 * Finds the rule that a new password breaks, in the order the API checks them: the length, then
 * the digit and the capital letter.
 *
 * @param password Password as typed.
 * @returns The rule broken, or `undefined` when the password is valid.
 * @example findNewPasswordIssue('lanterne2026') // "password_rules"
 */
export function findNewPasswordIssue(password: string): NewPasswordIssue | undefined {
  const length = countCharacters(password);
  if (length < PASSWORD_MIN_LENGTH) {
    return 'string_too_short';
  }
  if (length > PASSWORD_MAX_LENGTH) {
    return 'string_too_long';
  }
  const followsEveryRule = getPasswordChecks(password).every((check) => check.isMet);
  return followsEveryRule ? undefined : 'password_rules';
}

/**
 * Finds the rule that the address of the sign-in form breaks: missing, too long, without the end
 * of its domain, or else incomplete.
 *
 * @param email Address as typed.
 * @returns The rule broken, or `undefined` when the address is complete.
 * @example findLoginEmailIssue('camille@maisonlumen') // "without_domain_end"
 */
export function findLoginEmailIssue(email: string): LoginEmailIssue | undefined {
  const address = stripBlanks(email);
  if (address === '') {
    return 'missing';
  }
  if (countCharacters(email) > EMAIL_MAX_LENGTH) {
    return 'string_too_long';
  }
  if (isCompleteEmail(email)) {
    return undefined;
  }
  return EMAIL_WITHOUT_DOMAIN_END.test(address) ? 'without_domain_end' : 'incomplete';
}

/**
 * Finds the rule that the password of the sign-in form breaks, as the API checks it: present and
 * not too long. Blanks count, since they may be part of a password.
 *
 * @param password Password as typed.
 * @returns The rule broken, or `undefined` when the password can be sent.
 */
export function findLoginPasswordIssue(password: string): LoginPasswordIssue | undefined {
  const length = countCharacters(password);
  if (length === 0) {
    return 'string_too_short';
  }
  return length > PASSWORD_MAX_LENGTH ? 'string_too_long' : undefined;
}

/**
 * Tells how the line of the password rules under a new password looks, as in the ForgotPassword
 * mockup: grey while nothing is typed, green once the password follows every rule of the API,
 * red otherwise.
 *
 * @param password New password as typed.
 * @returns The state of the line.
 * @example getPasswordRuleState('Lanterne2026') // "met"
 */
export function getPasswordRuleState(password: string): PasswordRuleState {
  if (password === '') {
    return 'empty';
  }
  return findNewPasswordIssue(password) === undefined ? 'met' : 'unmet';
}

/** Parameters of {@link isConfirmationMismatch}. */
export interface IsConfirmationMismatchParams {
  /** New password as typed. */
  password: string;
  /** Its confirmation as typed. */
  confirmation: string;
}

/**
 * Tells whether to warn that the confirmation differs from the new password, as the
 * ForgotPassword mockup does as soon as the confirmation holds a character.
 *
 * @param params The new password and its confirmation.
 * @returns Whether the confirmation is typed and differs, blanks and case included.
 * @example isConfirmationMismatch({ password: 'Lanterne2026', confirmation: 'Lanterne' }) // true
 */
export function isConfirmationMismatch({
  password,
  confirmation,
}: IsConfirmationMismatchParams): boolean {
  const isTyped = confirmation !== '';
  return isTyped && confirmation !== password;
}
