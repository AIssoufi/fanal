/** Headers of the columns of a table of tokens, after those of the Typographie page. */
export const TOKEN_COLUMNS = { token: 'Jeton', sample: 'Exemple', usage: 'Usage' } as const;

/** Between the name of a token in the code and its value, such as `vars.space[4] · 16px`. */
export const PATH_SEPARATOR = ' · ';

/** Width of the column of the names, in pixels, as on the Typographie page. */
export const TOKEN_COLUMN_WIDTH_PX = 180;

/** Width of the column of the usages, in pixels, as on the Typographie page. */
export const USAGE_COLUMN_WIDTH_PX = 280;

/** How a table shows its tokens: a bar as long as a margin, or a square with a corner. */
export const SAMPLE_KINDS = ['bar', 'corner'] as const;
