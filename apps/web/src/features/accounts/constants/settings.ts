import type { AccountSettingsFormValues } from '../types';

/** Most usual slots that an account keeps, as the API allows. */
export const SLOTS_MAX_COUNT = 12;

/**
 * Longest signature of an account, in characters once its surrounding blanks are removed, as the
 * API allows.
 */
export const SIGNATURE_MAX_LENGTH = 200;

/** Time of a slot as the API checks it: `HH:MM` on 24 hours, such as `09:30`. */
export const SLOT_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Separator of the hours and the minutes of a slot as the API writes it: `09:30`. */
export const SLOT_SEPARATOR = ':';

/** Separator of the hours and the minutes of a slot as the mockup shows it: « 09 h 30 ». */
export const SLOT_LABEL_SEPARATOR = ' h ';

/** Values of the form of the settings of an account without an account to fill it. */
export const EMPTY_SETTINGS_VALUES: Readonly<AccountSettingsFormValues> = {
  name: '',
  slots: [],
  signature: '',
  requiresReview: false,
};

/**
 * Id of the form of the settings of an account, which « Enregistrer », at the bottom of the
 * dialog, sends from outside it.
 */
export const ACCOUNT_SETTINGS_FORM_ID = 'account-settings';
