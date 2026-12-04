/** Values of the "Informations" card of the profile, as typed. */
export interface ProfileFormValues {
  /** "Prénom et nom". */
  name: string;
  /** "Adresse e-mail". */
  email: string;
  /** "Fuseau horaire", an IANA time zone such as `Europe/Paris`. */
  timeZone: string;
}

/** Field of the "Informations" card. */
export type ProfileField = keyof ProfileFormValues;

/** Values of the form of a new password of the profile, as typed. */
export interface PasswordChangeFormValues {
  /** "Mot de passe actuel". */
  currentPassword: string;
  /** "Nouveau mot de passe". */
  newPassword: string;
}

/** Field of the form of a new password of the profile. */
export type PasswordChangeField = keyof PasswordChangeFormValues;

/**
 * Rule that the current password breaks: empty or too long before sending, or refused by the API
 * (`wrong_password`).
 */
export type CurrentPasswordIssue = 'string_too_short' | 'string_too_long' | 'wrong_password';

/** One choice of the menu of the time zones. */
export interface TimeZoneOption {
  /** IANA time zone sent to the API, such as `Europe/Paris`. */
  value: string;
  /** Text of the choice, such as "Europe/Paris (UTC+1)". */
  label: string;
}
