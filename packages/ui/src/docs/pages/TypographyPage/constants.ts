/** Title of the page. */
export const TYPOGRAPHY_TITLE = 'Typographie';

/** Names of a family and of families, feminine, for the count of the lede. */
export const FAMILY_NOUNS = { singular: 'famille', plural: 'familles', isFeminine: true } as const;

/** Names of a style and of styles, for the count of the lede. */
export const STYLE_NOUNS = { singular: 'style', plural: 'styles' } as const;

/** End of the lede, after the counts of families and styles (SbTypography mockup). */
export const TYPOGRAPHY_LEDE_END =
  'Un style se prend entier (taille, interligne, graisse)\u00a0: on ne compose pas une taille avec ' +
  'un autre interligne.';

/** Title of the table of the styles. */
export const SCALE_TITLE = 'Échelle';

/** Headers of the columns of the table of the styles. */
export const SCALE_COLUMNS = { style: 'Style', sample: 'Exemple', usage: 'Usage' } as const;

/** Width of the column of the names of the styles, in pixels (SbTypography mockup). */
export const STYLE_COLUMN_WIDTH_PX = 180;

/** Width of the column of the usages, in pixels (SbTypography mockup). */
export const USAGE_COLUMN_WIDTH_PX = 280;
