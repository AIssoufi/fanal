import { describe, expect, it } from 'vitest';

import { PASSWORD_MAX_LENGTH } from '../auth/constants/rules';
import {
  accountDeletionSchema,
  passwordChangeSchema,
  passwordChoiceSchema,
  profileSchema,
} from './schemas';

/** Valid values of the "Informations" card. */
const VALID_PROFILE = {
  name: 'Camille Roux',
  email: 'camille@maisonlumen.fr',
  timeZone: 'Europe/Paris',
};

/** Valid values of the form of a new password. */
const VALID_PASSWORD_CHANGE = { currentPassword: 'Lanterne2026', newPassword: 'Phare2027' };

/**
 * Lists the messages of the values that a schema refuses, by field.
 *
 * @param result Result of `safeParse`.
 * @returns Each refused field with its message.
 */
function messagesOf(result: {
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}): Record<string, string> {
  return Object.fromEntries(
    (result.error?.issues ?? []).map(({ path, message }) => [String(path[0]), message]),
  );
}

describe('profileSchema', () => {
  it('gives the name and the address without their surrounding blanks', () => {
    const result = profileSchema.parse({
      ...VALID_PROFILE,
      name: '  Camille Roux ',
      email: ' Camille@MaisonLumen.fr ',
    });

    expect(result).toEqual({
      name: 'Camille Roux',
      email: 'Camille@MaisonLumen.fr',
      timeZone: 'Europe/Paris',
    });
  });

  it('asks for a name, then a shorter one', () => {
    expect(messagesOf(profileSchema.safeParse({ ...VALID_PROFILE, name: '' }))).toEqual({
      name: 'Renseignez votre prénom et votre nom.',
    });
    expect(messagesOf(profileSchema.safeParse({ ...VALID_PROFILE, name: '   ' }))).toEqual({
      name: 'Renseignez votre prénom et votre nom.',
    });
    expect(profileSchema.safeParse({ ...VALID_PROFILE, name: 'a'.repeat(120) }).success).toBe(true);
    expect(
      messagesOf(profileSchema.safeParse({ ...VALID_PROFILE, name: 'a'.repeat(121) })),
    ).toEqual({ name: 'Raccourcissez votre nom\u00a0: 120 caractères au plus.' });
  });

  it('asks for a complete address of 320 characters at most', () => {
    expect(
      messagesOf(profileSchema.safeParse({ ...VALID_PROFILE, email: 'camille@maisonlumen' })),
    ).toEqual({ email: 'Saisissez une adresse e-mail complète.' });
    expect(messagesOf(profileSchema.safeParse({ ...VALID_PROFILE, email: '' }))).toEqual({
      email: 'Saisissez une adresse e-mail complète.',
    });
    expect(
      profileSchema.safeParse({ ...VALID_PROFILE, email: `${'a'.repeat(315)}@b.fr` }).success,
    ).toBe(true);
    expect(
      messagesOf(profileSchema.safeParse({ ...VALID_PROFILE, email: `${'a'.repeat(316)}@b.fr` })),
    ).toEqual({ email: 'Saisissez une adresse e-mail de 320 caractères au plus.' });
  });

  it('refuses values that are not text', () => {
    expect(profileSchema.safeParse({ ...VALID_PROFILE, timeZone: undefined }).success).toBe(false);
    expect(profileSchema.safeParse({ ...VALID_PROFILE, name: 42 }).success).toBe(false);
  });
});

describe('passwordChangeSchema', () => {
  it('accepts a current password and a new one that follows the rules', () => {
    expect(passwordChangeSchema.parse(VALID_PASSWORD_CHANGE)).toEqual(VALID_PASSWORD_CHANGE);
  });

  it('keeps the blanks of the passwords', () => {
    expect(
      passwordChangeSchema.parse({
        currentPassword: ' Lanterne 2026 ',
        newPassword: ' Phare2027 ',
      }),
    ).toEqual({ currentPassword: ' Lanterne 2026 ', newPassword: ' Phare2027 ' });
  });

  it('asks for the current password', () => {
    expect(
      messagesOf(passwordChangeSchema.safeParse({ ...VALID_PASSWORD_CHANGE, currentPassword: '' })),
    ).toEqual({ currentPassword: 'Saisissez votre mot de passe actuel.' });
  });

  it('tells the rules of a new password that breaks one', () => {
    const rules =
      'Le mot de passe doit faire 8 caractères minimum, dont un chiffre et une majuscule.';

    expect(
      messagesOf(passwordChangeSchema.safeParse({ ...VALID_PASSWORD_CHANGE, newPassword: '' })),
    ).toEqual({ newPassword: rules });
    expect(
      messagesOf(
        passwordChangeSchema.safeParse({ ...VALID_PASSWORD_CHANGE, newPassword: 'Phare20' }),
      ),
    ).toEqual({ newPassword: rules });
    expect(
      passwordChangeSchema.safeParse({ ...VALID_PASSWORD_CHANGE, newPassword: 'Phare202' }).success,
    ).toBe(true);
    expect(
      messagesOf(
        passwordChangeSchema.safeParse({ ...VALID_PASSWORD_CHANGE, newPassword: 'phare2027' }),
      ),
    ).toEqual({ newPassword: rules });
  });

  it('asks for passwords of 256 characters at most', () => {
    const tooLong = `A1${'a'.repeat(255)}`;

    expect(
      messagesOf(
        passwordChangeSchema.safeParse({ currentPassword: tooLong, newPassword: tooLong }),
      ),
    ).toEqual({
      currentPassword: 'Raccourcissez le mot de passe\u00a0: 256 caractères au plus.',
      newPassword: 'Raccourcissez le mot de passe\u00a0: 256 caractères au plus.',
    });
  });
});

describe('passwordChoiceSchema', () => {
  it('gives the new password alone, whatever the current password holds', () => {
    expect(passwordChoiceSchema.parse({ currentPassword: '', newPassword: 'Phare2027' })).toEqual({
      currentPassword: undefined,
      newPassword: 'Phare2027',
    });
    expect(
      passwordChoiceSchema.parse({ currentPassword: 'Lanterne2026', newPassword: 'Phare2027' })
        .currentPassword,
    ).toBeUndefined();
  });

  it('tells the rules of a new password that breaks one, and nothing of the current one', () => {
    const rules =
      'Le mot de passe doit faire 8 caractères minimum, dont un chiffre et une majuscule.';

    expect(
      messagesOf(passwordChoiceSchema.safeParse({ currentPassword: '', newPassword: '' })),
    ).toEqual({ newPassword: rules });
    expect(
      messagesOf(passwordChoiceSchema.safeParse({ currentPassword: '', newPassword: 'phare2027' })),
    ).toEqual({ newPassword: rules });
    expect(
      messagesOf(
        passwordChoiceSchema.safeParse({
          currentPassword: '',
          newPassword: `A1${'a'.repeat(255)}`,
        }),
      ),
    ).toEqual({ newPassword: 'Raccourcissez le mot de passe\u00a0: 256 caractères au plus.' });
  });
});

describe('accountDeletionSchema', () => {
  it.each([
    { name: 'a password', password: 'Lanterne2026' },
    { name: 'a password with blanks around, kept as typed', password: ' Lanterne 2026 ' },
    { name: 'the longest password', password: 'a'.repeat(PASSWORD_MAX_LENGTH) },
  ])('takes $name', ({ password }) => {
    expect(accountDeletionSchema.parse({ password })).toEqual({ password });
  });

  it.each([
    { name: 'an empty field', password: '', message: 'Saisissez votre mot de passe.' },
    {
      name: 'a password too long for the API',
      password: 'a'.repeat(PASSWORD_MAX_LENGTH + 1),
      message: 'Raccourcissez le mot de passe\u00a0: 256 caractères au plus.',
    },
  ])('refuses $name', ({ password, message }) => {
    expect(messagesOf(accountDeletionSchema.safeParse({ password }))).toEqual({
      password: message,
    });
  });
});
