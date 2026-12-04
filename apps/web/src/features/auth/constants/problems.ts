import type {
  FormError,
  LoginField,
  NewPasswordField,
  ResetRequestField,
  SignupField,
} from '../types';
import { AUTH_MESSAGES } from './messages';

/** Codes of the problems of the API that the forms answer with a message of their own. */
export const AUTH_PROBLEM_CODES = {
  invalidCredentials: 'invalid-credentials',
  noWorkspace: 'no-workspace',
  emailTaken: 'email-taken',
  tooManyAttempts: 'too-many-attempts',
  invalidRequest: 'invalid-request',
  invalidResetLink: 'invalid-reset-link',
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

/** Errors of the problems that only the request for a password reset link meets: none. */
export const RESET_REQUEST_PROBLEM_ERRORS: Readonly<Record<string, FormError<ResetRequestField>>> =
  {};

/** Error of a password reset link that no longer works: unknown, used, replaced or expired. */
export const INVALID_RESET_LINK_ERROR: FormError<never> = {
  message: AUTH_MESSAGES.invalidResetLink,
};

/**
 * Errors of the problems that only the form of a new password meets, by their code: a link that
 * no longer works, which the page shows on the request of a new link when it can.
 */
export const NEW_PASSWORD_PROBLEM_ERRORS: Readonly<Record<string, FormError<NewPasswordField>>> = {
  [AUTH_PROBLEM_CODES.invalidResetLink]: INVALID_RESET_LINK_ERROR,
};

/** Field of the body of a password reset that names the link, which a 422 may refuse. */
export const RESET_TOKEN_FIELD = 'token';
