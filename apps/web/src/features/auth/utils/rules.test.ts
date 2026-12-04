import { describe, expect, it } from 'vitest';

import {
  countCharacters,
  findLoginEmailIssue,
  findLoginPasswordIssue,
  findNameIssue,
  findNewEmailIssue,
  findNewPasswordIssue,
  getPasswordChecks,
  getPasswordRuleState,
  isCompleteEmail,
  isConfirmationMismatch,
  stripBlanks,
} from './rules';

/** Emoji drawn with two UTF-16 code units, which Python counts as one character. */
const EMOJI = String.fromCodePoint(0x1f56f);

/** No-break space, a blank for Python and JavaScript alike. */
const NO_BREAK_SPACE = String.fromCodePoint(0xa0);

/** File separator, a blank for Python but not for `String.prototype.trim()`. */
const FILE_SEPARATOR = String.fromCodePoint(0x1c);

/** Byte order mark, dropped by `String.prototype.trim()` but not by Python. */
const BYTE_ORDER_MARK = String.fromCodePoint(0xfeff);

/**
 * Builds a text of a given number of characters.
 *
 * @param length Number of characters.
 * @returns A text of that many letters "a".
 */
function textOf(length: number): string {
  return 'a'.repeat(length);
}

/**
 * Builds an address of a given number of characters.
 *
 * @param length Number of characters, 7 or more.
 * @returns A complete address of that length.
 */
function emailOf(length: number): string {
  const domain = '@x.fr';
  return `${textOf(length - domain.length)}${domain}`;
}

describe('countCharacters', () => {
  it('counts an emoji once, as Python does', () => {
    expect(countCharacters(`Lumen ${EMOJI}`)).toBe(7);
  });

  it('counts nothing in an empty text', () => {
    expect(countCharacters('')).toBe(0);
  });
});

describe('stripBlanks', () => {
  it('drops the spaces, tabs and line breaks around a text', () => {
    expect(stripBlanks(' \t Maison Lumen \n')).toBe('Maison Lumen');
  });

  it('keeps the blanks inside a text', () => {
    expect(stripBlanks('Maison  Lumen')).toBe('Maison  Lumen');
  });

  it('drops the blanks that Python drops and trim keeps', () => {
    expect(stripBlanks(`${FILE_SEPARATOR}${NO_BREAK_SPACE}Lumen${FILE_SEPARATOR}`)).toBe('Lumen');
  });

  it('keeps the byte order mark, as Python does', () => {
    expect(stripBlanks(`${BYTE_ORDER_MARK}Lumen`)).toBe(`${BYTE_ORDER_MARK}Lumen`);
  });

  it('gives an empty text for blanks only', () => {
    expect(stripBlanks(' \n\t ')).toBe('');
  });
});

describe('isCompleteEmail', () => {
  it.each(['camille@maisonlumen.fr', ' Camille@MaisonLumen.FR ', 'a@b.c', 'c.roux@lumen.co.uk'])(
    'accepts %j',
    (email) => {
      expect(isCompleteEmail(email)).toBe(true);
    },
  );

  it.each([
    '',
    'camille',
    'camille@',
    '@maisonlumen.fr',
    'camille@maisonlumen',
    'camille@maisonlumen.',
    'camille@.fr',
    'camille roux@lumen.fr',
    'camille@@lumen.fr',
    `camille@lumen${NO_BREAK_SPACE}x.fr`,
  ])('refuses %j', (email) => {
    expect(isCompleteEmail(email)).toBe(false);
  });
});

describe('findNameIssue', () => {
  it.each(['Camille Roux', 'C', textOf(120), `  ${textOf(118)}`])('accepts %j', (name) => {
    expect(findNameIssue(name)).toBeUndefined();
  });

  it('refuses an empty name as too short', () => {
    expect(findNameIssue('')).toBe('string_too_short');
  });

  it.each([' ', '\t\n', `${NO_BREAK_SPACE}${FILE_SEPARATOR}`])('refuses the blanks %j', (name) => {
    expect(findNameIssue(name)).toBe('blank_name');
  });

  it('refuses one character too many', () => {
    expect(findNameIssue(textOf(121))).toBe('string_too_long');
  });

  it('counts the blanks around a name in its length, as the API does', () => {
    expect(findNameIssue(` ${textOf(120)}`)).toBe('string_too_long');
  });

  it('counts an emoji as one character', () => {
    expect(findNameIssue(EMOJI.repeat(120))).toBeUndefined();
  });
});

describe('findNewEmailIssue', () => {
  it('accepts an address of 320 characters', () => {
    expect(findNewEmailIssue(emailOf(320))).toBeUndefined();
  });

  it('refuses an address of 321 characters', () => {
    expect(findNewEmailIssue(emailOf(321))).toBe('string_too_long');
  });

  it.each(['', '   ', 'camille@maisonlumen'])('refuses %j as incomplete', (email) => {
    expect(findNewEmailIssue(email)).toBe('incomplete_email');
  });
});

describe('getPasswordChecks', () => {
  it('lists the three rules in the order of the mockup', () => {
    expect(getPasswordChecks('')).toEqual([
      { rule: 'minLength', label: '8 caractères minimum', isMet: false },
      { rule: 'digit', label: 'un chiffre', isMet: false },
      { rule: 'capital', label: 'une majuscule', isMet: false },
    ]);
  });

  it('meets every rule with eight characters, a digit and a capital', () => {
    expect(getPasswordChecks('Lanterne2026').every((check) => check.isMet)).toBe(true);
  });

  it('meets the length at eight characters, not seven', () => {
    expect(getPasswordChecks(textOf(7))[0]?.isMet).toBe(false);
    expect(getPasswordChecks(textOf(8))[0]?.isMet).toBe(true);
  });

  it('counts neither an accented capital nor another digit', () => {
    const [, digit, capital] = getPasswordChecks('Élan٣aaaa');

    expect(digit?.isMet).toBe(false);
    expect(capital?.isMet).toBe(false);
  });
});

describe('findNewPasswordIssue', () => {
  it.each(['Lanterne2026', `A1${textOf(6)}`, `A1${textOf(254)}`])('accepts %j', (password) => {
    expect(findNewPasswordIssue(password)).toBeUndefined();
  });

  it.each(['', 'Lanter1'])('refuses %j as too short', (password) => {
    expect(findNewPasswordIssue(password)).toBe('string_too_short');
  });

  it('refuses 257 characters as too long', () => {
    expect(findNewPasswordIssue(`A1${textOf(255)}`)).toBe('string_too_long');
  });

  it('counts an emoji as one character', () => {
    expect(findNewPasswordIssue(`A1${EMOJI.repeat(6)}`)).toBeUndefined();
  });

  it.each(['lanterne2026', 'Lanternes', 'LANTERNE'])('refuses %j for its rules', (password) => {
    expect(findNewPasswordIssue(password)).toBe('password_rules');
  });
});

describe('findLoginEmailIssue', () => {
  it.each([' camille@maisonlumen.fr ', 'camille@lumen.fr.'])(
    'accepts %j, complete for the API',
    (email) => {
      expect(findLoginEmailIssue(email)).toBeUndefined();
    },
  );

  it.each(['', '   '])('finds %j missing', (email) => {
    expect(findLoginEmailIssue(email)).toBe('missing');
  });

  it('finds 321 characters too long', () => {
    expect(findLoginEmailIssue(emailOf(321))).toBe('string_too_long');
  });

  it.each(['camille@maisonlumen', 'camille@maisonlumen.', ' camille@lumen '])(
    'finds the end of the domain missing in %j',
    (email) => {
      expect(findLoginEmailIssue(email)).toBe('without_domain_end');
    },
  );

  it.each(['camille', 'camille@', '@maisonlumen.fr', 'camille@.fr'])(
    'finds %j incomplete',
    (email) => {
      expect(findLoginEmailIssue(email)).toBe('incomplete');
    },
  );
});

describe('findLoginPasswordIssue', () => {
  it.each(['x', ' ', textOf(256)])('accepts %j', (password) => {
    expect(findLoginPasswordIssue(password)).toBeUndefined();
  });

  it('finds an empty password too short', () => {
    expect(findLoginPasswordIssue('')).toBe('string_too_short');
  });

  it('finds 257 characters too long', () => {
    expect(findLoginPasswordIssue(textOf(257))).toBe('string_too_long');
  });
});

describe('getPasswordRuleState', () => {
  it('is empty while nothing is typed', () => {
    expect(getPasswordRuleState('')).toBe('empty');
  });

  it.each(['Lanterne2026', 'Abcdefg1', `A1${'a'.repeat(254)}`])('is met for "%s"', (password) => {
    expect(getPasswordRuleState(password)).toBe('met');
  });

  it.each([
    ['a character short', 'Abcdef1'],
    ['without a digit', 'Lanterne'],
    ['without a capital letter', 'lanterne2026'],
    ['with an accented capital alone', 'Élanterne2026'],
    ['a character too long', `A1${'a'.repeat(255)}`],
    ['made of blanks', '        '],
  ])('is unmet %s', (_case, password) => {
    expect(getPasswordRuleState(password)).toBe('unmet');
  });
});

describe('isConfirmationMismatch', () => {
  it('is false while the confirmation is empty', () => {
    expect(isConfirmationMismatch({ password: 'Lanterne2026', confirmation: '' })).toBe(false);
  });

  it('is false when the confirmation repeats the password', () => {
    expect(isConfirmationMismatch({ password: 'Lanterne2026', confirmation: 'Lanterne2026' })).toBe(
      false,
    );
  });

  it('is true as soon as the confirmation holds a character that differs', () => {
    expect(isConfirmationMismatch({ password: 'Lanterne2026', confirmation: 'L' })).toBe(true);
    expect(isConfirmationMismatch({ password: '', confirmation: 'L' })).toBe(true);
  });

  it('counts the case and the blanks', () => {
    expect(isConfirmationMismatch({ password: 'Lanterne2026', confirmation: 'lanterne2026' })).toBe(
      true,
    );
    expect(
      isConfirmationMismatch({ password: 'Lanterne2026', confirmation: 'Lanterne2026 ' }),
    ).toBe(true);
  });
});
