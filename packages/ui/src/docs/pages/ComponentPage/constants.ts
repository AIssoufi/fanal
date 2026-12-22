/** Pills next to the name of a component (SbButtonDocs mockup). */
export const STATUS_PILLS = {
  /** Every component of the kit is in use in the app. */
  status: 'Stable',
  /** The test of the stories fails on any axe violation, so a published page has none. */
  axe: 'axe\u00a0: 0 violation',
} as const;

/** Texts of the links of the head of the page (SbButtonDocs mockup). */
export const LINK_LABELS = {
  source: 'Code source',
  mockup: 'Maquette',
  sheet: 'Fiche du design system',
} as const;

/** Texts of the frame of the main story. */
export const PREVIEW_TEXTS = {
  /** The pages stay in the light theme, whatever the toolbar picked for the stories. */
  theme: 'Thème clair',
  showCode: 'Afficher le code',
  hideCode: 'Masquer le code',
  /** Button at the top right of the code. */
  copy: 'Copier',
  /** What the button says, and the page announces, for two seconds after a copy. */
  copied: 'Copié',
  /**
   * What the button says, and the page announces, for two seconds after a copy that the browser
   * refused or could not make (decision of December 8, 2026).
   */
  copyFailed: 'Copie impossible',
} as const;

/** Titles of the sections of the page, in their order (SbButtonDocs mockup). */
export const SECTION_TITLES = {
  variants: 'Variantes',
  usage: 'Usage',
  accessibility: 'Accessibilité',
  props: 'Propriétés',
  tokens: 'Jetons utilisés',
} as const;

/** Titles of the two boxes of the « Usage » section. */
export const USAGE_TITLES = {
  do: 'À faire',
  dont: 'À éviter',
} as const;

/** Sentence under the title of the « Propriétés » section. */
export const PROPS_LEDE = 'Tableau généré depuis les types du composant.';

/** Headers of the columns of the « Propriétés » table. */
export const PROPS_COLUMNS = {
  name: 'Nom',
  type: 'Type',
  defaultValue: 'Par défaut',
  description: 'Description',
} as const;

/** What a cell without value shows, as the « Par défaut » of a property without default. */
export const NO_VALUE = '—';

/** Numbers of columns that the « Variantes » grid accepts. */
export const VARIANT_COLUMN_COUNTS = [1, 2, 3, 4] as const;

/** Columns of the « Variantes » grid by default, as in SbButtonDocs. */
export const DEFAULT_VARIANT_COLUMNS = 4;

/** Between the groups of the path of a component, above its name: « Composants / Actions ». */
export const BREADCRUMB_SEPARATOR = ' / ';

/** Folder of the kit in the repository, before the paths that Storybook gives from it. */
export const KIT_FOLDER = 'packages/ui/';

/** Folder of the mockups in the repository. */
export const MOCKUPS_FOLDER = 'docs/maquettes/';

/** Folder of the sheets of the components in the repository, one folder each. */
export const SHEETS_FOLDER = 'docs/design-system/components/';

/** File of the sheet of a component, in its folder of {@link SHEETS_FOLDER}. */
export const SHEET_FILE = 'README.md';

/**
 * A story that Storybook renders in a frame of its own (`parameters.docs.story.inline: false`),
 * such as a dialog: its block, which holds the frame.
 */
export const STORYBOOK_FRAMED_STORY = '.sb-story:has(iframe)';
