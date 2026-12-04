import { z } from 'zod';

import {
  AUTH_MESSAGES,
  LOGIN_EMAIL_ISSUE_MESSAGES,
  LOGIN_PASSWORD_ISSUE_MESSAGES,
  NAME_ISSUE_MESSAGES,
  NEW_EMAIL_ISSUE_MESSAGES,
  NEW_PASSWORD_ISSUE_MESSAGES,
} from './constants/messages';
import {
  findLoginEmailIssue,
  findLoginPasswordIssue,
  findNameIssue,
  findNewEmailIssue,
  findNewPasswordIssue,
  stripBlanks,
} from './utils/rules';

/** Parameters of {@link checkedText}. */
export interface CheckedTextParams<Issue extends string> {
  /** Finds the rule that a value breaks, or `undefined` when it follows them all. */
  findIssue: (value: string) => Issue | undefined;
  /** Message of each rule. */
  messages: Readonly<Record<Issue, string>>;
}

/**
 * Builds the schema of a text field that follows the rules of the API: each value has at most one
 * error, the first rule it breaks, in the order the API checks them. The profile forms use it too.
 *
 * @param params How to find the broken rule, and the message of each rule.
 * @returns The schema of the field.
 */
export function checkedText<Issue extends string>({
  findIssue,
  messages,
}: CheckedTextParams<Issue>) {
  return z.string().superRefine((value, context) => {
    const issue = findIssue(value);
    if (issue !== undefined) {
      context.addIssue({ code: 'custom', message: messages[issue] });
    }
  });
}

/**
 * Schema of the address of an existing account, in the sign-in form and in the request for a
 * password reset link: complete, and without its surrounding blanks once valid.
 */
const knownEmailSchema = checkedText({
  findIssue: findLoginEmailIssue,
  messages: LOGIN_EMAIL_ISSUE_MESSAGES,
}).transform(stripBlanks);

/**
 * Sign-in form: a complete address and a password. It gives the body of `POST /auth/login`,
 * the address without its surrounding blanks.
 */
export const loginSchema = z.object({
  email: knownEmailSchema,
  password: checkedText({
    findIssue: findLoginPasswordIssue,
    messages: LOGIN_PASSWORD_ISSUE_MESSAGES,
  }),
  remember: z.boolean(),
});

/** Schema of a new password, with the rules of the API. */
const newPasswordSchema = checkedText({
  findIssue: findNewPasswordIssue,
  messages: NEW_PASSWORD_ISSUE_MESSAGES,
});

/** Schema of a name of the sign-up form: the user's or the workspace's. */
const nameSchema = checkedText({
  findIssue: findNameIssue,
  messages: NAME_ISSUE_MESSAGES,
}).transform(stripBlanks);

/**
 * Sign-up form, with the rules of the API and the box of the terms. It gives the values to send,
 * the names and the address without their surrounding blanks.
 */
export const signupSchema = z.object({
  name: nameSchema,
  email: checkedText({
    findIssue: findNewEmailIssue,
    messages: NEW_EMAIL_ISSUE_MESSAGES,
  }).transform(stripBlanks),
  password: newPasswordSchema,
  workspaceName: nameSchema,
  terms: z.boolean().refine((isAccepted) => isAccepted, {
    error: AUTH_MESSAGES.termsNotAccepted,
  }),
});

/** Values that the sign-up form gives once valid, before they become the body of the API. */
export type SignupFormOutput = z.output<typeof signupSchema>;

/**
 * Form that asks for a password reset link: a complete address, sent without its surrounding
 * blanks.
 */
export const resetRequestSchema = z.object({ email: knownEmailSchema });

/** Values that the form of a password reset link gives once valid: the body of the API. */
export type ResetRequestFormOutput = z.output<typeof resetRequestSchema>;

/**
 * Form that chooses a new password with a reset link: a password with the rules of the API, and
 * its confirmation, which must repeat it.
 */
export const resetPasswordSchema = z
  .object({ password: newPasswordSchema, confirmation: z.string() })
  .superRefine(({ password, confirmation }, context) => {
    if (confirmation !== password) {
      context.addIssue({
        code: 'custom',
        path: ['confirmation'],
        message: AUTH_MESSAGES.passwordsDiffer,
      });
    }
  });

/** Values that the form of a new password gives once valid. */
export type ResetPasswordFormOutput = z.output<typeof resetPasswordSchema>;
