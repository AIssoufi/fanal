import type {
  LoginEmailIssue,
  LoginPasswordIssue,
  NameIssue,
  NewEmailIssue,
  NewPasswordIssue,
} from '../types';

/** Texts of the errors of the sign-in and sign-up forms. */
export const AUTH_MESSAGES = {
  /** Signup mockup: a name or the brand is missing. */
  namesMissing: 'Renseignez votre nom et celui de votre marque.',
  /** Not in the mockups, approved by Adam: a name over `NAME_MAX_LENGTH` characters. */
  namesTooLong: 'Raccourcissez votre nom ou celui de votre marque\u00a0: 120 caractères au plus.',
  /** Not in the mockups, approved by Adam: the sign-in form without an address. */
  emailMissing: 'Saisissez votre adresse e-mail.',
  /** Signup mockup: an address that is not complete. */
  emailIncomplete: 'Saisissez une adresse e-mail complète.',
  /** SystemFeedback mockup: an address without the end of its domain. */
  emailWithoutEnd: 'Il manque la fin de l’adresse, par exemple .fr ou .com.',
  /** Not in the mockups, approved by Adam: an address over `EMAIL_MAX_LENGTH` characters. */
  emailTooLong: 'Saisissez une adresse e-mail de 320 caractères au plus.',
  /** Not in the mockups, approved by Adam: another account has the address (409). */
  emailTaken: 'Un compte utilise déjà cette adresse. Connectez-vous ou choisissez-en une autre.',
  /** Not in the mockups, approved by Adam: the sign-in form without a password. */
  passwordMissing: 'Saisissez votre mot de passe.',
  /** Signup mockup: the new password breaks one of the three rules. */
  passwordRules: 'Le mot de passe doit respecter les trois règles.',
  /** Not in the mockups, approved by Adam: a password over `PASSWORD_MAX_LENGTH` characters. */
  passwordTooLong: 'Raccourcissez le mot de passe\u00a0: 256 caractères au plus.',
  /** ForgotPassword mockup: the confirmation does not repeat the new password. */
  passwordsDiffer: 'Les deux mots de passe ne sont pas identiques.',
  /**
   * Not in the mockups, approved by Adam: a password reset link unknown, used, replaced or
   * expired (400 `invalid-reset-link`).
   */
  invalidResetLink:
    'Ce lien n’est plus valable\u00a0: il a expiré ou a déjà servi. Demandez-en un nouveau.',
  /**
   * Not in the mockups: the page of an invitation without a name; that of the Signup mockup,
   * without the brand.
   */
  nameMissing: 'Renseignez votre nom.',
  /** Not in the mockups: a name over `NAME_MAX_LENGTH` characters, on the page of an invitation. */
  nameTooLong: 'Raccourcissez votre nom\u00a0: 120 caractères au plus.',
  /** Invitation mockup: a wrong password of the account invited (401). */
  wrongPassword:
    'Mot de passe incorrect. Vérifiez-le ou choisissez «\u00a0Mot de passe oublié\u00a0?\u00a0».',
  /** Invitation mockup: the account invited is a member of the workspace already (409). */
  alreadyMember: 'Vous faites déjà partie de cet espace de travail. Connectez-vous pour y accéder.',
  /** Invitation mockup: the account invited works in another workspace (409). */
  memberElsewhere: 'Votre compte travaille déjà dans un autre espace de travail.',
  /**
   * Not in the mockups: an invitation unknown, replaced, accepted or expired (404
   * `invitation-not-found`).
   */
  invalidInvitation:
    'Ce lien d’invitation n’est plus valable\u00a0: il a expiré, a déjà servi ou a été remplacé.',
  /** Signup mockup: the terms are not accepted. */
  termsNotAccepted: 'Acceptez les conditions pour continuer.',
  /**
   * Decision of 9 December 2026 on #135: the step of the sign-up with Google lacks the brand, the
   * name of the user coming from Google.
   */
  brandMissing: 'Renseignez le nom de votre marque.',
  /** Not in the mockups: the brand over `NAME_MAX_LENGTH` characters, alone on its form. */
  brandTooLong: 'Raccourcissez le nom de votre marque\u00a0: 120 caractères au plus.',
  /** Not in the mockups, approved by Adam: wrong address or password (401). */
  invalidCredentials: 'Adresse e-mail ou mot de passe incorrect.',
  /**
   * Not in the mockups: an account that belongs to no workspace, signed in with its password (403)
   * or with Google (`sans-espace`). Decision of the designer of 8 December 2026 (part 13 of
   * `decisions-6-decembre.md`): it says what to do, ask an admin for an invitation.
   */
  noWorkspace:
    'Ce compte n’appartient à aucun espace de travail. Demandez une invitation à un administrateur de votre équipe.',
  /** Not in the mockups, approved by Adam: the API cannot be reached, or fails (5xx). */
  serverUnreachable: 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
  /** Not in the mockups, approved by Adam: start of the message of a 429. */
  tooManyAttempts: 'Trop de tentatives.',
  /** Not in the mockups: wait of a 429 whose `Retry-After` is missing. */
  retryInAFewMinutes: 'Réessayez dans quelques minutes.',
  /** Not in the mockups, approved by Adam: start of the wait of a 429, before its minutes. */
  retryIn: 'Réessayez dans',
  /** Unit of a wait of one minute. */
  minute: 'minute',
  /** Unit of a wait of several minutes. */
  minutes: 'minutes',
  /**
   * SystemFeedback mockup: the action of an error toast, which tries again; SignupGoogle mockup:
   * the button of an address that could not be read on opening (écart #144).
   */
  retry: 'Réessayer',
} as const;

/** Profile and MobileMenu mockups: the button that signs out, in the profile and the sidebar. */
export const LOG_OUT_LABEL = 'Se déconnecter';

/** Seconds in a minute, to tell the wait of a 429 in minutes. */
export const SECONDS_PER_MINUTE = 60;

/** Messages of the rules that a name breaks, in the sign-up form. */
export const NAME_ISSUE_MESSAGES: Readonly<Record<NameIssue, string>> = {
  string_too_short: AUTH_MESSAGES.namesMissing,
  blank_name: AUTH_MESSAGES.namesMissing,
  string_too_long: AUTH_MESSAGES.namesTooLong,
};

/**
 * Messages of the rules that the name of the brand breaks when it is the only name of its form, as
 * on the step of the sign-up with Google when Google gave the name of the user.
 */
export const BRAND_NAME_ISSUE_MESSAGES: Readonly<Record<NameIssue, string>> = {
  string_too_short: AUTH_MESSAGES.brandMissing,
  blank_name: AUTH_MESSAGES.brandMissing,
  string_too_long: AUTH_MESSAGES.brandTooLong,
};

/** Messages of the rules that the name of a new member breaks, on the page of an invitation. */
export const MEMBER_NAME_ISSUE_MESSAGES: Readonly<Record<NameIssue, string>> = {
  string_too_short: AUTH_MESSAGES.nameMissing,
  blank_name: AUTH_MESSAGES.nameMissing,
  string_too_long: AUTH_MESSAGES.nameTooLong,
};

/** Messages of the rules that the address of a new account breaks. */
export const NEW_EMAIL_ISSUE_MESSAGES: Readonly<Record<NewEmailIssue, string>> = {
  incomplete_email: AUTH_MESSAGES.emailIncomplete,
  string_too_long: AUTH_MESSAGES.emailTooLong,
};

/** Messages of the rules that a new password breaks. */
export const NEW_PASSWORD_ISSUE_MESSAGES: Readonly<Record<NewPasswordIssue, string>> = {
  string_too_short: AUTH_MESSAGES.passwordRules,
  password_rules: AUTH_MESSAGES.passwordRules,
  string_too_long: AUTH_MESSAGES.passwordTooLong,
};

/** Messages of the rules that the address of the sign-in form breaks. */
export const LOGIN_EMAIL_ISSUE_MESSAGES: Readonly<Record<LoginEmailIssue, string>> = {
  missing: AUTH_MESSAGES.emailMissing,
  string_too_long: AUTH_MESSAGES.emailTooLong,
  without_domain_end: AUTH_MESSAGES.emailWithoutEnd,
  incomplete: AUTH_MESSAGES.emailIncomplete,
};

/** Messages of the rules that the password of the sign-in form breaks. */
export const LOGIN_PASSWORD_ISSUE_MESSAGES: Readonly<Record<LoginPasswordIssue, string>> = {
  string_too_short: AUTH_MESSAGES.passwordMissing,
  string_too_long: AUTH_MESSAGES.passwordTooLong,
};
