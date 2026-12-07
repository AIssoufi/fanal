/** Example written in each family (SbTypography mockup). */
export const FAMILY_SAMPLE = 'Aa Bb 123';

/** What each family is for, by id of family of `tokens.json` (SbTypography mockup). */
export const FAMILY_USAGES: Readonly<Record<string, string>> = {
  display: 'Titres, chiffres clés, nom du produit.',
  sans: 'Texte, libellés, boutons, champs.',
};

/** Before the weights of a family, by number of weights. */
export const WEIGHTS_LABEL = { one: 'Graisse', several: 'Graisses' } as const;

/** Start of the name of a family in the code, before its id. */
export const VARS_FONT_PREFIX = 'vars.font.';
