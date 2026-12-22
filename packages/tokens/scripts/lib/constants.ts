import type { ThemeId } from './types.ts';

/** Themes the contract needs; `tokens.json` must give every themed token a value for each. */
export const THEME_IDS: readonly ThemeId[] = ['light', 'dark'];

/** Prefix of the spacing token names, dropped from the contract keys. */
export const SPACE_PREFIX = 'space-';

/** Prefix of the radius token names, dropped from the contract keys. */
export const RADIUS_PREFIX = 'radius-';

/** Prefix of the shadow token names, dropped from the contract keys. */
export const SHADOW_PREFIX = 'shadow-';

/** Prefix of the motion token names, dropped from the contract keys. */
export const MOTION_PREFIX = 'motion-';

/** Letter spacing of the typography styles that do not set one. */
export const DEFAULT_LETTER_SPACING = 'normal';

/** The design tokens of the design system: the source of the theme. */
export const TOKENS_SOURCE_URL = new URL(
  '../../../../docs/design-system/tokens.json',
  import.meta.url,
);

/** Module written by the generator, read by the theme contract. */
export const GENERATED_MODULE_URL = new URL('../../src/generated/tokens.ts', import.meta.url);

/** Header of the generated module, which tells readers not to edit it by hand. */
export const GENERATED_HEADER = [
  '// Generated from docs/design-system/tokens.json by packages/tokens/scripts/generate-tokens.ts.',
  '// Do not edit: run `pnpm --filter @fanal/tokens generate` instead.',
].join('\n');

/** JSDoc of the constant exported by the generated module. */
export const THEME_VALUES_DOC =
  '/** Values of every design token in the light and dark themes, as CSS strings. */';
