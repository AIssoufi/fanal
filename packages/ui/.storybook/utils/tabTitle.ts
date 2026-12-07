import {
  DOCS_ENTRY_NAME,
  BRAND_NAME,
  STORYBOOK_NAME_SEPARATOR,
  STORYBOOK_PATH_SEPARATOR,
  STORYBOOK_TITLE,
  STORYBOOK_TITLE_SUFFIX,
  TAB_NAME_SEPARATOR,
  TAB_TITLE_SUFFIX,
} from '../constants';

/**
 * Turns a tab title written by Storybook into the one of Fanal UI: the last group of the path,
 * the name of the story after a « · », then « – Fanal UI ». A « Documentation » entry, or a story
 * named as its page (the single story of « Couleurs »), keeps its title alone. A title that
 * Storybook did not write, such as one already turned, comes back as it is, so that a watcher of
 * the title can call it on every change.
 *
 * @param title The title of the tab.
 * @returns The title of Fanal UI.
 * @example
 * formatTabTitle('Composants / Actions / Button - Principal ⋅ Storybook');
 * // 'Button · Principal – Fanal UI'
 * formatTabTitle('Accueil - Documentation ⋅ Storybook'); // 'Accueil – Fanal UI'
 */
export function formatTabTitle(title: string | null | undefined): string {
  const value = title ?? '';
  const isEmptyOrBare = value.trim() === '' || value.trim() === STORYBOOK_TITLE;
  if (isEmptyOrBare) {
    return BRAND_NAME;
  }
  if (!value.endsWith(STORYBOOK_TITLE_SUFFIX)) {
    return value;
  }

  const entry = value.slice(0, -STORYBOOK_TITLE_SUFFIX.length);
  const lastGroupStart = entry.lastIndexOf(STORYBOOK_PATH_SEPARATOR);
  const lastGroup =
    lastGroupStart === -1 ? entry : entry.slice(lastGroupStart + STORYBOOK_PATH_SEPARATOR.length);
  const [component = '', ...nameParts] = lastGroup.split(STORYBOOK_NAME_SEPARATOR);
  const name = nameParts.join(STORYBOOK_NAME_SEPARATOR);
  const hasOwnName = name !== '' && name !== DOCS_ENTRY_NAME && name !== component;
  if (component === '') {
    return BRAND_NAME;
  }
  const label = hasOwnName ? `${component}${TAB_NAME_SEPARATOR}${name}` : component;
  return `${label}${TAB_TITLE_SUFFIX}`;
}
