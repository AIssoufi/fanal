import type { GoogleSignInFailure } from '../../router/types';
import type { PASSWORD_RULE_LABELS } from './constants/rules';

/** Rule that a name breaks, named as the API names it in a 422. */
export type NameIssue = 'string_too_short' | 'string_too_long' | 'blank_name';

/** Rule that the address of a new account breaks, named as the API names it in a 422. */
export type NewEmailIssue = 'string_too_long' | 'incomplete_email';

/** Rule that a new password breaks, named as the API names it in a 422. */
export type NewPasswordIssue = 'string_too_short' | 'string_too_long' | 'password_rules';

/**
 * Rule that the address of the sign-in form breaks. The form checks the address is complete,
 * unlike the API, which only answers that no account has it.
 */
export type LoginEmailIssue = 'missing' | 'string_too_long' | 'without_domain_end' | 'incomplete';

/** Rule that the password of the sign-in form breaks. */
export type LoginPasswordIssue = 'string_too_short' | 'string_too_long';

/** Rule of the checklist of a new password, a key of {@link PASSWORD_RULE_LABELS}. */
export type PasswordRule = keyof typeof PASSWORD_RULE_LABELS;

/** Range of Unicode code points, its first and its last included, such as `[0x09, 0x0d]`. */
export type CodePointRange = readonly [first: number, last: number];

/** One line of the checklist of a new password. */
export interface PasswordCheck {
  /** Rule checked. */
  rule: PasswordRule;
  /** Label of the rule, such as "un chiffre". */
  label: string;
  /** Whether the password follows it. */
  isMet: boolean;
}

/**
 * Values of the form of the page of an invitation, as typed. The address of the invitation
 * gives only its password; a new address gives a name, a new password and accepts the terms.
 */
export interface InvitationFormValues {
  /** Name of a new account, "Prénom et nom". */
  name: string;
  /** New password, or the password of the account of the address, "Mot de passe". */
  password: string;
  /** Whether a new account accepts the terms of use and the privacy policy. */
  terms: boolean;
}

/** Field of the form of the page of an invitation. */
export type InvitationField = keyof InvitationFormValues;

/** Values of the sign-in form, as typed. */
export interface LoginFormValues {
  /** Address, "Adresse e-mail". */
  email: string;
  /** Password, "Mot de passe". */
  password: string;
  /** Box "Rester connecté sur cet ordinateur". */
  remember: boolean;
}

/** Values of the sign-up form, as typed. */
export interface SignupFormValues {
  /** "Prénom et nom". */
  name: string;
  /** "E-mail professionnel". */
  email: string;
  /** "Mot de passe". */
  password: string;
  /** "Nom de votre marque ou entreprise", which becomes the name of the workspace. */
  workspaceName: string;
  /** Box that accepts the terms of use and the privacy policy. */
  terms: boolean;
}

/** Field of the sign-up form. */
export type SignupField = keyof SignupFormValues;

/**
 * Values of the form of the step of the sign-up with Google, as typed. The address comes from
 * Google, and so does the name when Google gives one: the form then hides its field.
 */
export interface GoogleSignupFormValues {
  /** "Prénom et nom", asked only when Google gave no name. */
  name: string;
  /** "Nom de votre marque ou entreprise", which becomes the name of the workspace. */
  workspaceName: string;
  /** Box that accepts the terms of use and the privacy policy. */
  terms: boolean;
}

/** Field of the form of the step of the sign-up with Google. */
export type GoogleSignupField = keyof GoogleSignupFormValues;

/** Field of the sign-in form that can hold an error. */
export type LoginField = Exclude<keyof LoginFormValues, 'remember'>;

/** How a form shows the refusals of one field of the body sent to the API, from a 422. */
export interface ApiFieldMessages<Field extends string> {
  /** Field of the form to mark. */
  field: Field;
  /** Message of each rule, by the code that the API gives it. */
  messages: Readonly<Record<string, string>>;
  /** Message of a rule that `messages` does not know. */
  fallback: string;
}

/** Error of a form, answered by the API or found before sending. */
export interface FormError<Field extends string> {
  /** Field to mark, or `undefined` for an error of the whole form. */
  field?: Field;
  /** Text of the error. */
  message: string;
}

/** Values of the form that asks for a password reset link, as typed. */
export interface ResetRequestFormValues {
  /** Address of the account, "Adresse e-mail". */
  email: string;
}

/** Field of the form that asks for a password reset link. */
export type ResetRequestField = keyof ResetRequestFormValues;

/** Values of the form that chooses a new password with a reset link, as typed. */
export interface NewPasswordFormValues {
  /** "Nouveau mot de passe". */
  password: string;
  /** "Confirmer le mot de passe", which must repeat the new password. */
  confirmation: string;
}

/** Field of the form of a new password. */
export type NewPasswordField = keyof NewPasswordFormValues;

/**
 * State of the line of the password rules under a new password, as the ForgotPassword mockup
 * colors it: nothing typed yet, every rule met, or a rule broken.
 */
export type PasswordRuleState = 'empty' | 'met' | 'unmet';

/**
 * Why "Essayer la démo" failed: the demo has no data yet (503 `demo-unavailable`), too many demo
 * sessions left the connection (429), or the API failed or could not be reached.
 */
export type DemoError = 'unavailable' | 'tooMany' | 'failed';

/**
 * Why a sign-in with Google failed: a reason that the API wrote in the address once back from
 * Google, or `unreachable` when its start could not reach the API, or the API failed (5xx).
 */
export type GoogleSignInError = GoogleSignInFailure | 'unreachable';
