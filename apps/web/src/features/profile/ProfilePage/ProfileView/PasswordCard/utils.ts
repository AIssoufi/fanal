import { PROFILE_TEXTS } from '../../../constants/texts';
import { PASSWORD_SAVE_INFO } from './constants';
import type { PasswordCardContent, PasswordSave } from './types';

/** Parameters of {@link getPasswordCardContent}. */
export interface GetPasswordCardContentParams {
  /**
   * Whether the account has a password, as the API says it (`has_password`); only `false` means
   * none, so that a missing or odd value keeps the card of an account with a password.
   */
  hasPassword?: unknown;
  /** What the card saved on this page, or `undefined` before any save. */
  lastSave?: PasswordSave;
  /** When the password last changed, such as "Modifié pour la dernière fois il y a 3 mois.". */
  ageInfo?: string;
}

/**
 * Tells what the closed "Mot de passe" card shows and what its form asks. An account without a
 * password, created with Google, gets the state « Compte Google » of the decision on #148: its
 * line and « Choisir un mot de passe », then a form without the current password. Once it chose
 * one, the card is the one of an account with a password, with « Mot de passe enregistré à
 * l’instant. » as its line.
 *
 * @param params What the API says of the password, what the card saved and the age of the
 *   password.
 * @returns The line, the text of the button and whether the form asks the current password.
 * @example getPasswordCardContent({ hasPassword: false }).editLabel // 'Choisir un mot de passe'
 */
export function getPasswordCardContent({
  hasPassword,
  lastSave,
  ageInfo,
}: GetPasswordCardContentParams): PasswordCardContent {
  const isWithoutPassword = hasPassword === false && lastSave === undefined;
  if (isWithoutPassword) {
    return {
      needsCurrentPassword: false,
      info: PROFILE_TEXTS.googlePasswordInfo,
      editLabel: PROFILE_TEXTS.choosePassword,
    };
  }
  return {
    needsCurrentPassword: true,
    info: lastSave === undefined ? ageInfo : PASSWORD_SAVE_INFO[lastSave],
    editLabel: PROFILE_TEXTS.editPassword,
  };
}
