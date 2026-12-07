import { REPOSITORY_FILE_URL } from '../../../constants';
import { KIT_FOLDER, LINK_LABELS, MOCKUPS_FOLDER, SHEET_FILE, SHEETS_FOLDER } from '../constants';
import type { ComponentLink } from '../types';

/** End of the file of the stories of a component, such as `Button.stories.tsx`. */
const STORIES_FILE_PATTERN = /^\.\/(src\/.+)\.stories\.tsx$/;

/** A file name of `docs/maquettes`, such as `Main.dc.html`, without folder. */
const MOCKUP_FILE_PATTERN = /^[\w-]+\.dc\.html$/;

/** A name of component, such as `Button`, that can name a folder. */
const COMPONENT_NAME_PATTERN = /^\w+$/;

/** The parent folders at the start of a relative path, such as `../../`. */
const LEADING_PARENTS_PATTERN = /^(?:\.\.\/)+/;

/**
 * Turns a path relative to a file of the kit, as `import.meta.glob` gives it, into its path from
 * the root of the repository.
 *
 * @param relativePath Path such as `../../../docs/design-system/components/Card/README.md`.
 * @returns The path from the root, such as `docs/design-system/components/Card/README.md`.
 * @example
 * toRepositoryPath('../../../docs/maquettes/Main.dc.html'); // 'docs/maquettes/Main.dc.html'
 */
export function toRepositoryPath(relativePath: string): string {
  return relativePath.replace(LEADING_PARENTS_PATTERN, '');
}

/**
 * Turns the file of the stories of a component, as Storybook gives it from the kit, into the path
 * of the component in the repository.
 *
 * @param storiesFile File of the stories, such as `./src/components/Button/Button.stories.tsx`.
 * @returns The path, such as `packages/ui/src/components/Button/Button.tsx`; an empty text for any
 * other file.
 * @example
 * toComponentSourcePath('./src/components/Button/Button.stories.tsx');
 * // 'packages/ui/src/components/Button/Button.tsx'
 */
export function toComponentSourcePath(storiesFile: string): string {
  const match = STORIES_FILE_PATTERN.exec(storiesFile);
  return match === null ? '' : `${KIT_FOLDER}${match[1] ?? ''}.tsx`;
}

/**
 * Builds the path of the sheet of a component in the repository.
 *
 * @param name Name of the component, such as `Button`.
 * @returns The path, such as `docs/design-system/components/Button/README.md`; an empty text for
 * a name that cannot name a folder.
 */
export function toSheetPath(name: string): string {
  return COMPONENT_NAME_PATTERN.test(name) ? `${SHEETS_FOLDER}${name}/${SHEET_FILE}` : '';
}

/** Parameters of {@link buildComponentLinks}. */
export interface BuildComponentLinksParams {
  /** File of the stories, such as `./src/components/Button/Button.stories.tsx`. */
  storiesFile?: string;
  /** Name of the component, such as `Button`. */
  name?: string;
  /** File of `docs/maquettes` that draws the component, such as `Main.dc.html`. */
  mockup?: string;
  /** Paths of the sheets that exist in the repository, from its root. */
  sheetPaths?: readonly string[];
}

/**
 * Builds the links of the head of the page of a component, to files of the repository on GitHub:
 * its code, the mockup that draws it, then its sheet of the design system. A link whose file is
 * unknown, or missing from the repository for the sheet, is left out.
 *
 * @param params The file of the stories, the name, the mockup and the sheets that exist.
 * @returns The links, in their order of the SbButtonDocs mockup.
 * @example
 * buildComponentLinks({
 *   storiesFile: './src/components/Button/Button.stories.tsx',
 *   name: 'Button',
 *   mockup: 'Main.dc.html',
 *   sheetPaths: ['docs/design-system/components/Button/README.md'],
 * });
 * // Code source, Maquette and Fiche du design system
 */
export function buildComponentLinks({
  storiesFile = '',
  name = '',
  mockup = '',
  sheetPaths = [],
}: BuildComponentLinksParams): ComponentLink[] {
  const sourcePath = toComponentSourcePath(storiesFile);
  const mockupPath = MOCKUP_FILE_PATTERN.test(mockup) ? `${MOCKUPS_FOLDER}${mockup}` : '';
  const sheetPath = toSheetPath(name);
  const hasSheet = sheetPath !== '' && sheetPaths.includes(sheetPath);

  const links = [
    { label: LINK_LABELS.source, path: sourcePath },
    { label: LINK_LABELS.mockup, path: mockupPath },
    { label: LINK_LABELS.sheet, path: hasSheet ? sheetPath : '' },
  ];
  return links
    .filter(({ path }) => path !== '')
    .map(({ label, path }) => ({ label, href: `${REPOSITORY_FILE_URL}${path}` }));
}
