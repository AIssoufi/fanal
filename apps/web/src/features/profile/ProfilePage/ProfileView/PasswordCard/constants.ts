import { PROFILE_TEXTS } from '../../../constants/texts';
import type { PasswordSave } from './types';

/** Line of the closed card right after a save on this page, by what was saved. */
export const PASSWORD_SAVE_INFO: Readonly<Record<PasswordSave, string>> = {
  changed: PROFILE_TEXTS.passwordJustChanged,
  chosen: PROFILE_TEXTS.passwordJustSaved,
};
