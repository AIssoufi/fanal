import type {
  FormError,
  InvitationField,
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
  invitationNotFound: 'invitation-not-found',
  alreadyMember: 'already-member',
  memberElsewhere: 'member-elsewhere',
  demoUnavailable: 'demo-unavailable',
  googleSignInUnavailable: 'google-sign-in-unavailable',
  googleSignUpExpired: 'google-sign-up-expired',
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

/**
 * Errors of the problems that only the form of an invitation meets, by their code: a wrong
 * password, an account that works in a workspace already, an address that got an account
 * meanwhile, or a link that no longer works, which the page shows on its own when it can.
 */
export const INVITATION_PROBLEM_ERRORS: Readonly<Record<string, FormError<InvitationField>>> = {
  [AUTH_PROBLEM_CODES.invalidCredentials]: {
    field: 'password',
    message: AUTH_MESSAGES.wrongPassword,
  },
  [AUTH_PROBLEM_CODES.alreadyMember]: { message: AUTH_MESSAGES.alreadyMember },
  [AUTH_PROBLEM_CODES.memberElsewhere]: { message: AUTH_MESSAGES.memberElsewhere },
  [AUTH_PROBLEM_CODES.emailTaken]: { message: AUTH_MESSAGES.emailTaken },
  [AUTH_PROBLEM_CODES.invitationNotFound]: { message: AUTH_MESSAGES.invalidInvitation },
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

/** Field of the address of an invitation route that names the link, which a 422 may refuse. */
export const INVITATION_TOKEN_FIELD = 'token';
