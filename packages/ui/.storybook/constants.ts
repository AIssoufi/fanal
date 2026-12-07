/** Name of the kit: alternative text of the logo and end of the tab titles. */
export const BRAND_NAME = 'Fanal UI';

/** Address of the Storybook online, where the logo leads. */
export const SITE_URL = 'https://storybook.issoufi.fr';

/** Address of the app online, behind the « Application » link of the toolbar. */
export const APP_URL = 'https://fanal.issoufi.fr';

/** Label of the link to the app, in the toolbar. */
export const APP_LINK_LABEL = 'Application';

/** Logo of the sidebar, served at the root of the site by `staticDirs`. */
export const BRAND_IMAGE = 'brand-on-dark.svg';

/** Size of the logo of the sidebar, in pixels, as in the SbWelcome mockup. */
export const BRAND_IMAGE_SIZE_PX = { width: 128, height: 32 } as const;

/**
 * Files of Inter that the interface loads in `manager-head.html`: the latin subset, in the weights
 * of the theme. `main.ts` serves these alone, out of the hundreds of the package.
 */
export const MANAGER_FONT_FILES = [
  'inter-latin-400-normal.woff2',
  'inter-latin-600-normal.woff2',
  'inter-latin-700-normal.woff2',
] as const;

/** Monospace fonts of the code and the names of properties (SbBrand mockup). */
export const CODE_FONT = 'ui-monospace, Menlo, Consolas, monospace';

/** End of the tab titles that Storybook writes, as in « Button - Primary ⋅ Storybook ». */
export const STORYBOOK_TITLE_SUFFIX = ' ⋅ Storybook';

/** Tab title of Storybook while no entry is open. */
export const STORYBOOK_TITLE = 'Storybook';

/** End of the tab titles of Fanal UI, as in « Button · Principal – Fanal UI ». */
export const TAB_TITLE_SUFFIX = ` – ${BRAND_NAME}`;

/** Between the path of an entry and its name, in the titles that Storybook writes. */
export const STORYBOOK_NAME_SEPARATOR = ' - ';

/** Between the groups of the path of an entry, in the titles that Storybook writes. */
export const STORYBOOK_PATH_SEPARATOR = ' / ';

/** Between the component and its story, in the tab titles of Fanal UI. */
export const TAB_NAME_SEPARATOR = ' · ';

/**
 * Name of the documentation entries, such as the page of a component above its stories
 * (SbButtonDocs mockup). It is left out of the tab title: « Accueil – Fanal UI », « Button – Fanal
 * UI ».
 */
export const DOCS_ENTRY_NAME = 'Documentation';

/**
 * Order of the sidebar (`storySorts` of main.ts), from `docs/maquettes/storybook.md`: the pages,
 * then the components by group. The names of the components stay those that the code imports.
 */
export const STORY_ORDER = [
  'Accueil',
  'Fondations',
  ['Couleurs', 'Typographie', 'Espacements et rayons', 'Icônes', 'Logo'],
  'Guides',
  ['Règles de conception', 'Accessibilité'],
  'Composants',
  [
    'Actions',
    ['Button', 'IconButton', 'SegmentedControl'],
    'Formulaires',
    ['Field', 'TextField', 'TextArea', 'CharCounter', 'CharMeter'],
    'Retours',
    ['Banner', 'Callout', 'Toast', 'Spinner', 'Dialog'],
    'Données',
    ['Card', 'StatusPill', 'NetworkBadge', 'AccountChip', 'CalendarEvent'],
    'Navigation',
    ['NavItem'],
  ],
];
