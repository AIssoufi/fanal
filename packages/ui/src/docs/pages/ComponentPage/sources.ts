import { toRepositoryPath } from './utils/links';

/**
 * Sheets of the components of the design system, by their path from this file. They are never
 * loaded: only their paths tell which components have a sheet, so the page links the sheets that
 * exist, and a new one gets its link without code.
 */
const SHEET_FILES = import.meta.glob(
  '../../../../../../docs/design-system/components/*/README.md',
  {
    query: '?raw',
    import: 'default',
  },
);

/** Paths of the sheets of the components from the root of the repository. */
export const SHEET_PATHS: readonly string[] = Object.keys(SHEET_FILES).map(toRepositoryPath);
