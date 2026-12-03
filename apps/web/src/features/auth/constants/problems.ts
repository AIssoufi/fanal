import type { FormError, LoginField, SignupField } from '../types';
import { AUTH_MESSAGES } from './messages';

/** Codes of the problems of the API that the forms answer with a message of their own. */
export const AUTH_PROBLEM_CODES = {
  invalidCredentials: 'invalid-credentials',
  noWorkspace: 'no-workspace',
  emailTaken: 'email-taken',
  tooManyAttempts: 'too-many-attempts',
  invalidRequest: 'invalid-request',
} as const;

/** Status of the answer of the API to too many attempts. */
export const TOO_MANY_REQUESTS_STATUS = 429;

/** Errors of the problems that only the sign-in form meets, by their code. */
export const LOGIN_PROBLEM_ERRORS: Readonly<Record<string, FormError<LoginField>>> = {
  [AUTH_PROBLEM_CODES.invalidCredentials]: { message: AUTH_MESSAGES.invalidCredentials },
  [AUTH_PROBLEM_CODES.noWorkspace]: { message: AUTH_MESSAGES.noWorkspace },
};

/** Errors of the problems that only the sign-up form meets, by their code. */
export const SIGNUP_PROBLEM_ERRORS: Readonly<Record<string, FormError<SignupField>>> = {
  [AUTH_PROBLEM_CODES.emailTaken]: { field: 'email', message: AUTH_MESSAGES.emailTaken },
};

/** Error of a form whose request the API failed (5xx) or never received (lost network). */
export const UNREACHABLE_ERROR: FormError<never> = { message: AUTH_MESSAGES.serverUnreachable };
