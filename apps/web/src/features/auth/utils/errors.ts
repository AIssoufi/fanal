import { ApiError } from '../../../api/ApiError';
import { getProblemCode } from '../../../api/problems';
import type { ProblemIssue } from '../../../api/types';
import { GOOGLE_SIGNUP_API_FIELDS, LOGIN_API_FIELDS, SIGNUP_API_FIELDS } from '../constants/forms';
import { AUTH_MESSAGES, SECONDS_PER_MINUTE } from '../constants/messages';
import {
  AUTH_PROBLEM_CODES,
  LOGIN_PROBLEM_ERRORS,
  SIGNUP_PROBLEM_ERRORS,
  TOO_MANY_REQUESTS_STATUS,
  UNREACHABLE_ERROR,
} from '../constants/problems';
import { GOOGLE_SIGNUP_TEXTS } from '../GoogleSignupPage/constants';
import type {
  ApiFieldMessages,
  FormError,
  GoogleSignupField,
  LoginField,
  SignupField,
} from '../types';

/** Parameters of {@link readOwn}. */
interface ReadOwnParams<Value> {
  /** Table to read. */
  table: Readonly<Partial<Record<string, Value>>>;
  /** Key sent by the API, such as a field or a code. */
  key: string | undefined;
}

/**
 * Reads an entry of a table by a key that comes from the API, ignoring the keys that every object
 * inherits, such as `constructor`.
 *
 * @param params The table and the key.
 * @returns The entry, or `undefined` when the table has none for the key.
 */
function readOwn<Value>({ table, key }: ReadOwnParams<Value>): Value | undefined {
  const hasEntry = key !== undefined && Object.hasOwn(table, key);
  return hasEntry ? table[key] : undefined;
}

/**
 * Tells how long to wait before a new try, in whole minutes, from the `Retry-After` of a 429:
 * "Réessayez dans 12 minutes.", or "dans 1 minute" for a minute or less.
 *
 * @param retryAfterSeconds Seconds to wait, missing when the API did not tell them.
 * @returns The sentence, which says "dans quelques minutes" without a usable wait.
 * @example formatRetryWait(700) // "Réessayez dans 12 minutes."
 */
export function formatRetryWait(retryAfterSeconds: number | undefined): string {
  const hasWait =
    retryAfterSeconds !== undefined && Number.isFinite(retryAfterSeconds) && retryAfterSeconds >= 0;
  if (!hasWait) {
    return AUTH_MESSAGES.retryInAFewMinutes;
  }
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / SECONDS_PER_MINUTE));
  const unit = minutes === 1 ? AUTH_MESSAGES.minute : AUTH_MESSAGES.minutes;
  return `${AUTH_MESSAGES.retryIn} ${String(minutes)} ${unit}.`;
}

/**
 * Tells how long to wait after too many attempts, from the `Retry-After` of the 429: "Trop de
 * tentatives. Réessayez dans 12 minutes."
 *
 * @param retryAfterSeconds Seconds to wait, missing when the API did not tell them.
 * @returns The message, which says "dans quelques minutes" without a usable wait.
 * @example formatTooManyAttempts(700) // "Trop de tentatives. Réessayez dans 12 minutes."
 */
export function formatTooManyAttempts(retryAfterSeconds: number | undefined): string {
  return `${AUTH_MESSAGES.tooManyAttempts} ${formatRetryWait(retryAfterSeconds)}`;
}

/** Parameters of {@link toFieldErrors}. */
interface ToFieldErrorsParams<Field extends string> {
  /** Values that the API refused, from the `errors` of its 422. */
  issues: readonly ProblemIssue[];
  /** How the form shows the refusals of each field of the body. */
  apiFields: Readonly<Record<string, ApiFieldMessages<Field>>>;
}

/**
 * Turns the refusals of a 422 into errors of the fields of a form, one per field, the first one
 * the API gave. A 422 on no known field becomes an error of the whole form.
 *
 * @param params The refusals and how the form shows them.
 * @returns The errors to show, one at least.
 */
function toFieldErrors<Field extends string>({
  issues,
  apiFields,
}: ToFieldErrorsParams<Field>): FormError<Field>[] {
  const messages = new Map<Field, string>();
  issues.forEach(({ field, code }) => {
    const target = readOwn({ table: apiFields, key: field });
    const isFirstOfItsField = target !== undefined && !messages.has(target.field);
    if (!isFirstOfItsField) {
      return;
    }
    const message = readOwn({ table: target.messages, key: code }) ?? target.fallback;
    messages.set(target.field, message);
  });
  if (messages.size === 0) {
    return [UNREACHABLE_ERROR];
  }
  return Array.from(messages, ([field, message]) => ({ field, message }));
}

/** Parameters of {@link getSubmitErrors}. */
export interface GetSubmitErrorsParams<Field extends string> {
  /** Error of the request, of any kind. */
  error: unknown;
  /** How the form shows the refusals of each field of the body. */
  apiFields: Readonly<Record<string, ApiFieldMessages<Field>>>;
  /** Errors of the problems that only this form meets, by their code. */
  problemErrors: Readonly<Record<string, FormError<Field>>>;
}

/**
 * Turns the error of a form of the `/auth` routes into the errors to show: the refused fields of a
 * 422, the wait of a 429, the message of a problem of this form, or else that the server does not
 * answer (lost network, 5xx).
 *
 * @param params The error and how the form shows it.
 * @returns The errors, one at least.
 */
export function getSubmitErrors<Field extends string>({
  error,
  apiFields,
  problemErrors,
}: GetSubmitErrorsParams<Field>): FormError<Field>[] {
  if (!(error instanceof ApiError)) {
    return [UNREACHABLE_ERROR];
  }
  const code = getProblemCode(error);
  const isTooManyAttempts =
    code === AUTH_PROBLEM_CODES.tooManyAttempts || error.status === TOO_MANY_REQUESTS_STATUS;
  if (isTooManyAttempts) {
    return [{ message: formatTooManyAttempts(error.retryAfterSeconds) }];
  }
  if (code === AUTH_PROBLEM_CODES.invalidRequest) {
    return toFieldErrors({ issues: error.problem?.errors ?? [], apiFields });
  }
  return [readOwn({ table: problemErrors, key: code }) ?? UNREACHABLE_ERROR];
}

/**
 * Turns the error of a sign-in into the errors to show.
 *
 * @param error Error of `logIn`, of any kind.
 * @returns The errors, one at least: of a field, or of the whole form.
 * @example getLoginErrors(new ApiError({ status: 401, problem })) // wrong address or password
 */
export function getLoginErrors(error: unknown): FormError<LoginField>[] {
  return getSubmitErrors({
    error,
    apiFields: LOGIN_API_FIELDS,
    problemErrors: LOGIN_PROBLEM_ERRORS,
  });
}

/**
 * Turns the error of a sign-up into the errors to show.
 *
 * @param error Error of `signUp`, of any kind.
 * @returns The errors, one at least: of a field, such as a taken address, or of the whole form.
 */
export function getSignupErrors(error: unknown): FormError<SignupField>[] {
  return getSubmitErrors({
    error,
    apiFields: SIGNUP_API_FIELDS,
    problemErrors: SIGNUP_PROBLEM_ERRORS,
  });
}

/**
 * Tells whether the address of a sign-up with Google can no longer be used: the API answered 401
 * `google-sign-up-expired`, without the cookie of the sign-up or once it expired.
 *
 * @param error Error of a request of the step of the sign-up, of any kind.
 * @returns Whether the user must sign in with Google again.
 */
export function isGoogleSignUpExpired(error: unknown): boolean {
  return (
    error instanceof ApiError && getProblemCode(error) === AUTH_PROBLEM_CODES.googleSignUpExpired
  );
}

/**
 * Tells why the step of the sign-up with Google can go no further after a failed sending, so that
 * it hides its form and leads back to the sign-in: the sign-up expired, or an account took the
 * address meanwhile.
 *
 * @param error Error of `signUpWithGoogle`, of any kind.
 * @returns The message, or `undefined` when the form stays.
 * @example getGoogleSignupEnd(new ApiError({ status: 409, problem })) // "Un compte Fanal utilise…"
 */
export function getGoogleSignupEnd(error: unknown): string | undefined {
  if (isGoogleSignUpExpired(error)) {
    return GOOGLE_SIGNUP_TEXTS.expired;
  }
  const isAddressTaken =
    error instanceof ApiError && getProblemCode(error) === AUTH_PROBLEM_CODES.emailTaken;
  return isAddressTaken ? GOOGLE_SIGNUP_TEXTS.emailTaken : undefined;
}

/**
 * Turns the error of a sending of the step of the sign-up with Google that keeps its form into the
 * errors to show: the refused fields of a 422, the wait of a 429, or else that the server does not
 * answer.
 *
 * @param error Error of `signUpWithGoogle`, of any kind.
 * @returns The errors, one at least: of a field, or of the whole form.
 */
export function getGoogleSignupErrors(error: unknown): FormError<GoogleSignupField>[] {
  return getSubmitErrors({ error, apiFields: GOOGLE_SIGNUP_API_FIELDS, problemErrors: {} });
}
