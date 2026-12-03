// Rules of the sign-in and sign-up forms, the same as those of the API (`docs/authentication.md`,
// `fanal/domain/users.py` and `fanal/domain/passwords.py`).

import type { CodePointRange } from '../types';
import { toCharacterClass } from '../utils/characterClass';

/** Most characters of an e-mail address, as RFC 5321 allows. */
export const EMAIL_MAX_LENGTH = 320;

/** Most characters of the name of a person or of a workspace. */
export const NAME_MAX_LENGTH = 120;

/** Fewest characters of a new password. */
export const PASSWORD_MIN_LENGTH = 8;

/** Most characters of a password, so that nobody makes the API hash a huge text. */
export const PASSWORD_MAX_LENGTH = 256;

/**
 * Characters that Python's `str.strip()` and `\s` take as blanks, which differ a little from
 * those of `String.prototype.trim()`: the tab to the carriage return, the separators 0x1c to
 * 0x1f, the space, the next line, the no-break spaces and the spaces of Unicode.
 */
export const PYTHON_BLANK_RANGES: readonly CodePointRange[] = [
  [0x09, 0x0d],
  [0x1c, 0x20],
  [0x85, 0x85],
  [0xa0, 0xa0],
  [0x1680, 0x1680],
  [0x2000, 0x200a],
  [0x2028, 0x2029],
  [0x202f, 0x202f],
  [0x205f, 0x205f],
  [0x3000, 0x3000],
];

/** Inside of a character class of the blanks of Python, written as escapes. */
const BLANKS = toCharacterClass(PYTHON_BLANK_RANGES);

/** Blanks around a name or an address, which the API drops. */
export const SURROUNDING_BLANKS = new RegExp(`^[${BLANKS}]+|[${BLANKS}]+$`, 'gu');

/**
 * Complete address: a name, an at sign, then a domain with a dot, such as
 * `camille@maisonlumen.fr`, without blanks, as the API tests it.
 */
export const COMPLETE_EMAIL = new RegExp(`^[^@${BLANKS}]+@[^@${BLANKS}]+\\.[^@${BLANKS}]+$`, 'u');

/**
 * Address whose domain lacks its end, such as `camille@maisonlumen` or `camille@maisonlumen.`:
 * the sign-in form then tells which part is missing.
 */
export const EMAIL_WITHOUT_DOMAIN_END = new RegExp(`^[^@${BLANKS}]+@[^@.${BLANKS}]+\\.?$`, 'u');

/** A digit, as the password rules count it: those of ASCII only. */
export const DIGIT = /[0-9]/;

/** A capital letter, as the password rules count it: those of ASCII only, so "É" does not count. */
export const CAPITAL_LETTER = /[A-Z]/;

/** Labels of the password rules, in the order of the checklist of the Signup mockup. */
export const PASSWORD_RULE_LABELS = {
  minLength: '8 caractères minimum',
  digit: 'un chiffre',
  capital: 'une majuscule',
} as const;
