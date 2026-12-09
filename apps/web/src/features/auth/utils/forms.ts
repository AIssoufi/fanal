import type { GoogleSignUpRequest, SignUpRequest } from '../../../api/types';
import { GOOGLE_SIGNUP_FIELD_ORDER, SIGNUP_FIELD_ORDER } from '../constants/forms';
import {
  googleSignupSchemaOf,
  signupSchema,
  type GoogleSignupFormOutput,
  type SignupFormOutput,
} from '../schemas';
import type { GoogleSignupFormValues, SignupFormValues } from '../types';

/** Issue of a schema of a form, as Zod gives it: the field it refuses and its message. */
export interface FormIssue {
  /** Path of the value refused, whose first part is the field. */
  path: readonly PropertyKey[];
  /** Message to show. */
  message: string;
}

/** Parameters of {@link findBlocker}. */
export interface FindBlockerParams<Field extends string> {
  /** Issues of the schema of the form, none when it can be sent. */
  issues: readonly FormIssue[];
  /** Fields in the order the form tells what is missing. */
  order: readonly Field[];
}

/**
 * Tells what keeps a form from being sent, as the line under the disabled button of the Signup
 * mockup: the message of the first field, in the order of the form, that breaks a rule.
 *
 * @param params The issues of the schema and the order of the fields.
 * @returns The message, or `undefined` when no field of the order breaks a rule.
 */
export function findBlocker<Field extends string>({
  issues,
  order,
}: FindBlockerParams<Field>): string | undefined {
  const blockingField = order.find((field) => issues.some((issue) => issue.path[0] === field));
  return issues.find((issue) => issue.path[0] === blockingField)?.message;
}

/**
 * Tells what keeps the sign-up form from being sent, as the line under the disabled button of the
 * Signup mockup: the first field that breaks a rule, in the order of the mockup (the names, the
 * address, the password, then the terms).
 *
 * @param values Values of the form as typed.
 * @returns The message of the first broken rule, or `undefined` when the form can be sent.
 * @example getSignupBlocker(SIGNUP_DEFAULT_VALUES) // "Renseignez votre nom et celui de votre marque."
 */
export function getSignupBlocker(values: SignupFormValues): string | undefined {
  const result = signupSchema.safeParse(values);
  if (result.success) {
    return undefined;
  }
  return findBlocker({ issues: result.error.issues, order: SIGNUP_FIELD_ORDER });
}

/**
 * Turns the valid values of the sign-up form into the body of `POST /auth/signup`. The box of the
 * terms stays in the form: the API does not receive it.
 *
 * @param values Values that the schema of the form gave.
 * @returns The body to send.
 */
export function toSignUpRequest({
  name,
  email,
  password,
  workspaceName,
}: SignupFormOutput): SignUpRequest {
  return { name, email, password, workspace_name: workspaceName };
}

/** Parameters of {@link getGoogleSignupBlocker}. */
export interface GetGoogleSignupBlockerParams {
  /** Values of the form as typed. */
  values: GoogleSignupFormValues;
  /** Whether the form asks for the name of the user, which Google did not give. */
  asksName: boolean;
}

/**
 * Tells what keeps the form of the step of the sign-up with Google from being sent, as the line
 * under the disabled button: « Renseignez le nom de votre marque. » when Google gave the name,
 * « Renseignez votre nom et celui de votre marque. » when the form asks it, then « Acceptez les
 * conditions pour continuer. ».
 *
 * @param params The values and whether the form asks for the name.
 * @returns The message of the first broken rule, or `undefined` when the form can be sent.
 * @example getGoogleSignupBlocker({ values: GOOGLE_SIGNUP_DEFAULT_VALUES, asksName: false })
 * // "Renseignez le nom de votre marque."
 */
export function getGoogleSignupBlocker({
  values,
  asksName,
}: GetGoogleSignupBlockerParams): string | undefined {
  const result = googleSignupSchemaOf({ asksName }).safeParse(values);
  if (result.success) {
    return undefined;
  }
  return findBlocker({ issues: result.error.issues, order: GOOGLE_SIGNUP_FIELD_ORDER });
}

/** Parameters of {@link toGoogleSignUpRequest}. */
export interface ToGoogleSignUpRequestParams {
  /** Values that the schema of the form gave. */
  values: GoogleSignupFormOutput;
  /** Whether the form asked for the name of the user, which Google did not give. */
  asksName: boolean;
}

/**
 * Turns the valid values of the form of the step of the sign-up with Google into the body of
 * `POST /auth/google/signup`: the name only when the form asked it, and the box of the terms,
 * which the API checks too.
 *
 * @param params The values and whether the form asked for the name.
 * @returns The body to send.
 */
export function toGoogleSignUpRequest({
  values,
  asksName,
}: ToGoogleSignUpRequestParams): GoogleSignUpRequest {
  const body: GoogleSignUpRequest = {
    workspace_name: values.workspaceName,
    accept_terms: values.terms,
  };
  return asksName ? { ...body, name: values.name } : body;
}
