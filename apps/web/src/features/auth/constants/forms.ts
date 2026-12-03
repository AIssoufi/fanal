import type {
  ApiFieldMessages,
  LoginField,
  LoginFormValues,
  SignupField,
  SignupFormValues,
} from '../types';
import {
  AUTH_MESSAGES,
  LOGIN_EMAIL_ISSUE_MESSAGES,
  LOGIN_PASSWORD_ISSUE_MESSAGES,
  NAME_ISSUE_MESSAGES,
  NEW_EMAIL_ISSUE_MESSAGES,
  NEW_PASSWORD_ISSUE_MESSAGES,
} from './messages';

/** Type of the errors that the API answered, set on a field with `setError`. */
export const SERVER_ERROR_TYPE = 'server';

/** Where the app goes once the user signed in: the dashboard, as in the Login mockup. */
export const AFTER_LOGIN_PATH = '/';

/**
 * Where the app goes once the account is created: the accounts page, where the user connects
 * their social accounts (the Signup mockup leads to ConnectAccount, ticket T17).
 */
export const AFTER_SIGNUP_PATH = '/comptes';

/**
 * Fields of the sign-in body that a 422 of the API may name, with the field of the form they
 * mark and the message of each rule; an unknown rule takes the fallback.
 */
export const LOGIN_API_FIELDS: Readonly<Record<string, ApiFieldMessages<LoginField>>> = {
  email: {
    field: 'email',
    messages: LOGIN_EMAIL_ISSUE_MESSAGES,
    fallback: AUTH_MESSAGES.emailIncomplete,
  },
  password: {
    field: 'password',
    messages: LOGIN_PASSWORD_ISSUE_MESSAGES,
    fallback: AUTH_MESSAGES.passwordMissing,
  },
};

/**
 * Fields of the sign-up body that a 422 of the API may name, with the field of the form they
 * mark and the message of each rule; an unknown rule takes the fallback.
 */
export const SIGNUP_API_FIELDS: Readonly<Record<string, ApiFieldMessages<SignupField>>> = {
  name: { field: 'name', messages: NAME_ISSUE_MESSAGES, fallback: AUTH_MESSAGES.namesMissing },
  workspace_name: {
    field: 'workspaceName',
    messages: NAME_ISSUE_MESSAGES,
    fallback: AUTH_MESSAGES.namesMissing,
  },
  email: {
    field: 'email',
    messages: NEW_EMAIL_ISSUE_MESSAGES,
    fallback: AUTH_MESSAGES.emailIncomplete,
  },
  password: {
    field: 'password',
    messages: NEW_PASSWORD_ISSUE_MESSAGES,
    fallback: AUTH_MESSAGES.passwordRules,
  },
};

/**
 * Fields of the sign-up form in the order the Signup mockup tells what is missing: the names,
 * the address, the password, then the terms.
 */
export const SIGNUP_FIELD_ORDER: readonly SignupField[] = [
  'name',
  'workspaceName',
  'email',
  'password',
  'terms',
];

/** Values of the sign-in form when it opens; "Rester connecté" is ticked, as in the mockup. */
export const LOGIN_DEFAULT_VALUES: LoginFormValues = { email: '', password: '', remember: true };

/** Values of the sign-up form when it opens. */
export const SIGNUP_DEFAULT_VALUES: SignupFormValues = {
  name: '',
  email: '',
  password: '',
  workspaceName: '',
  terms: false,
};
