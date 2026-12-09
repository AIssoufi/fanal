/**
 * What the "Mot de passe" card saved on this page: a password changed (`changed`), or the first
 * password of an account without one, created with Google (`chosen`).
 */
export type PasswordSave = 'changed' | 'chosen';

/** What the closed "Mot de passe" card shows, and what its form asks. */
export interface PasswordCardContent {
  /**
   * Whether the account has a password, which the form asks first; `false` for an account created
   * with Google that did not choose one yet.
   */
  needsCurrentPassword: boolean;
  /** Line above the button, or `undefined` to leave it out. */
  info: string | undefined;
  /** Text of the button that opens the form. */
  editLabel: string;
}
