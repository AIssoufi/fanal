/**
 * Monospace fonts of the code and the token names of the documentation pages, as the SbColors and
 * SbTypography mockups write them: `tokens.json` has no code family.
 */
export const CODE_FONT_FAMILY = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

/** Small capitals above the title of the foundation pages. */
export const FOUNDATIONS_EYEBROW = 'Fondations';

/** Small capitals above the title of the guide pages. */
export const GUIDES_EYEBROW = 'Guides';

/** Titles of the documentation pages in the sidebar, which their `.mdx` files repeat. */
export const DOC_PAGE_TITLES = {
  welcome: 'Accueil',
  colors: 'Fondations/Couleurs',
  typography: 'Fondations/Typographie',
  spacingAndRadii: 'Fondations/Espacements et rayons',
  icons: 'Fondations/Icônes',
  logo: 'Fondations/Logo',
  designRules: 'Guides/Règles de conception',
  accessibility: 'Guides/Accessibilité',
} as const;

/** Sizes at which the kit draws its icons, in pixels (SbWelcome mockup). */
export const ICON_SIZES_PX = [16, 20, 24] as const;

/** README of the design system, whose sections some pages import as they are. */
export const DESIGN_SYSTEM_README_HEADINGS = {
  iconography: 'Iconographie',
  accessibility: 'Accessibilité',
  designRules: 'Règles de conception',
} as const;

/** Address of the repository of Fanal on GitHub. */
export const REPOSITORY_URL = 'https://github.com/AIssoufi/fanal';

/** Address of a file of the main branch of the repository, before its path from the root. */
export const REPOSITORY_FILE_URL = `${REPOSITORY_URL}/blob/main/`;
