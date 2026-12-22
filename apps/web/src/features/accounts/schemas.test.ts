import { describe, expect, it } from 'vitest';

import { accountSettingsSchema } from './schemas';

/** Values of the form of the Facebook page, as the AccountSettings mockup shows them. */
const MOCKUP_VALUES = {
  name: 'Maison Lumen',
  slots: ['09:30', '12:00', '18:00'],
  signature: 'Maison Lumen, atelier de luminaires · #maisonlumen',
  requiresReview: true,
};

/**
 * Returns the messages of the refusals of some values, by field.
 *
 * @param values Values of the form.
 * @returns Each refused field with its message.
 */
function refusalsOf(values: unknown): Record<string, string | undefined> {
  const result = accountSettingsSchema.safeParse(values);
  if (result.success) {
    return {};
  }
  return Object.fromEntries(
    result.error.issues.map(({ path, message }) => [path.join('.'), message]),
  );
}

describe('accountSettingsSchema', () => {
  it('takes the values of the mockup', () => {
    expect(accountSettingsSchema.parse(MOCKUP_VALUES)).toEqual(MOCKUP_VALUES);
  });

  it('removes the surrounding blanks, and sorts the slots, each once', () => {
    const values = {
      name: '  Lumen Boutique \n',
      slots: ['18:00', '09:30', '18:00'],
      signature: '  À bientôt  ',
      requiresReview: false,
    };

    expect(accountSettingsSchema.parse(values)).toEqual({
      name: 'Lumen Boutique',
      slots: ['09:30', '18:00'],
      signature: 'À bientôt',
      requiresReview: false,
    });
  });

  it('takes no slot and an empty signature', () => {
    const values = { ...MOCKUP_VALUES, slots: [], signature: '   ' };

    expect(accountSettingsSchema.parse(values)).toMatchObject({ slots: [], signature: '' });
  });

  it.each(['', '   '])('refuses the empty name %j', (name) => {
    expect(refusalsOf({ ...MOCKUP_VALUES, name })).toEqual({
      name: 'Renseignez le nom affiché du compte.',
    });
  });

  it('takes a name of 120 characters and refuses 121', () => {
    expect(refusalsOf({ ...MOCKUP_VALUES, name: 'a'.repeat(120) })).toEqual({});
    expect(refusalsOf({ ...MOCKUP_VALUES, name: 'a'.repeat(121) })).toEqual({
      name: 'Raccourcissez le nom\u00a0: 120 caractères au plus.',
    });
  });

  it('takes a signature of 200 characters and refuses 201', () => {
    expect(refusalsOf({ ...MOCKUP_VALUES, signature: 'a'.repeat(200) })).toEqual({});
    expect(refusalsOf({ ...MOCKUP_VALUES, signature: 'a'.repeat(201) })).toEqual({
      signature: 'Raccourcissez la signature\u00a0: 200 caractères au plus.',
    });
  });

  it('refuses values of another type', () => {
    const refusals = refusalsOf({ name: 3, slots: 'midi', signature: null, requiresReview: 'oui' });

    expect(Object.keys(refusals).sort()).toEqual(['name', 'requiresReview', 'signature', 'slots']);
  });
});
