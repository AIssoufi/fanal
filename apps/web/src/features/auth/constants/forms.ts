import type {
  ApiFieldMessages,
  GoogleSignupField,
  GoogleSignupFormValues,
  InvitationField,
  InvitationFormValues,
  LoginField,
  LoginFormValues,
  NewPasswordField,
  NewPasswordFormValues,
  ResetRequestField,
  ResetRequestFormValues,
  SignupField,
  SignupFormValues,
} from '../types';
import {
  AUTH_MESSAGES,
  BRAND_NAME_ISSUE_MESSAGES,
  LOGIN_EMAIL_ISSUE_MESSAGES,
  LOGIN_PASSWORD_ISSUE_MESSAGES,
  MEMBER_NAME_ISSUE_MESSAGES,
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

/** Where the app goes once the user signed out: the sign-in page, as the Profile mockup links. */
export const AFTER_LOGOUT_PATH = '/connexion';

/**
 * Sign-up page, where « Créer mon compte » of the demo leads once the visitor left the demo, as
 * the DemoAccess and MobileDemo mockups link.
 */
export const SIGNUP_PATH = '/inscription';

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

/**
 * Fields of the form of the step of the sign-up with Google in the order it tells what is missing,
 * as the Signup mockup: the names, then the terms.
 */
export const GOOGLE_SIGNUP_FIELD_ORDER: readonly GoogleSignupField[] = [
  'name',
  'workspaceName',
  'terms',
];

/** Values of the form of the step of the sign-up with Google when it opens. */
export const GOOGLE_SIGNUP_DEFAULT_VALUES: GoogleSignupFormValues = {
  name: '',
  workspaceName: '',
  terms: false,
};

/**
 * Fields of the body of the step of the sign-up with Google that a 422 may name, with the field
 * of the form they mark and the message of each rule; an unknown rule takes the fallback. The
 * terms, which the button waits for, can only be refused by a page out of date.
 */
export const GOOGLE_SIGNUP_API_FIELDS: Readonly<
  Record<string, ApiFieldMessages<GoogleSignupField>>
> = {
  name: { field: 'name', messages: NAME_ISSUE_MESSAGES, fallback: AUTH_MESSAGES.namesMissing },
  workspace_name: {
    field: 'workspaceName',
    messages: BRAND_NAME_ISSUE_MESSAGES,
    fallback: AUTH_MESSAGES.brandMissing,
  },
  accept_terms: { field: 'terms', messages: {}, fallback: AUTH_MESSAGES.termsNotAccepted },
};

/**
 * Fields of the form of an invitation in the order it tells what is missing, as the Signup
 * mockup: the name, the password, then the terms.
 */
export const INVITATION_FIELD_ORDER: readonly InvitationField[] = ['name', 'password', 'terms'];

/** Values of the form of an invitation when it opens. */
export const INVITATION_DEFAULT_VALUES: InvitationFormValues = {
  name: '',
  password: '',
  terms: false,
};

/**
 * Fields of the body of an acceptance that a 422 of the API may name, with the field of the form
 * they mark and the message of each rule; an unknown rule takes the fallback.
 */
export const INVITATION_API_FIELDS: Readonly<Record<string, ApiFieldMessages<InvitationField>>> = {
  name: {
    field: 'name',
    messages: MEMBER_NAME_ISSUE_MESSAGES,
    fallback: AUTH_MESSAGES.nameMissing,
  },
  password: {
    field: 'password',
    messages: NEW_PASSWORD_ISSUE_MESSAGES,
    fallback: AUTH_MESSAGES.passwordRules,
  },
};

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

/**
 * Fields of the body of a request for a password reset link that a 422 of the API may name, with
 * the field of the form they mark and the message of each rule.
 */
export const RESET_REQUEST_API_FIELDS: Readonly<
  Record<string, ApiFieldMessages<ResetRequestField>>
> = {
  email: {
    field: 'email',
    messages: NEW_EMAIL_ISSUE_MESSAGES,
    fallback: AUTH_MESSAGES.emailIncomplete,
  },
};

/**
 * Fields of the body of a new password that a 422 of the API may name, with the field of the form
 * they mark and the message of each rule. A refused token means a link that no longer works.
 */
export const NEW_PASSWORD_API_FIELDS: Readonly<Record<string, ApiFieldMessages<NewPasswordField>>> =
  {
    password: {
      field: 'password',
      messages: NEW_PASSWORD_ISSUE_MESSAGES,
      fallback: AUTH_MESSAGES.passwordRules,
    },
  };

/** Values of the form that asks for a password reset link when it opens. */
export const RESET_REQUEST_DEFAULT_VALUES: ResetRequestFormValues = { email: '' };

/** Values of the form of a new password when it opens. */
export const NEW_PASSWORD_DEFAULT_VALUES: NewPasswordFormValues = {
  password: '',
  confirmation: '',
};
