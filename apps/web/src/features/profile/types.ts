import type { CalloutTone } from '@fanal/ui';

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

/** Values of the confirmation of the deletion of the account, as typed. */
export interface AccountDeletionFormValues {
  /** "Mot de passe". */
  password: string;
}

/**
 * Rule that the password of the deletion breaks: empty or too long before sending, or refused by
 * the API (`wrong_password`).
 */
export type DeletionPasswordIssue = CurrentPasswordIssue;

/**
 * Where a refusal of the deletion shows, and what takes the focus: `password` under the field,
 * which takes it; `google` above the buttons, « Continuer avec Google » taking it; `form` above
 * the buttons, the focus staying on the button pressed.
 */
export type DeletionRefusalPlace = 'password' | 'google' | 'form';

/** Refusal of the deletion of the account, which stays as it was. */
export interface DeletionRefusal {
  /** Text of the refusal. */
  message: string;
  /** `neutral` for a choice of the user, `danger` for the others. */
  tone: CalloutTone;
  /** Where it shows, and what takes the focus. */
  place: DeletionRefusalPlace;
  /** Whether it is drawn as the error of a field, without the box of a callout. */
  isInline?: boolean;
}

/** What the deletion of an account removes and leaves, line by line. */
export interface DeletionSummary {
  /** Lines of « Ce qui est supprimé ». */
  deleted: string[];
  /** Lines of « Ce qui reste »; empty when nothing stays, and the heading goes too. */
  kept: string[];
}

/** One choice of the menu of the time zones. */
export interface TimeZoneOption {
  /** IANA time zone sent to the API, such as `Europe/Paris`. */
  value: string;
  /** Text of the choice, such as "Europe/Paris (UTC+1)". */
  label: string;
}
