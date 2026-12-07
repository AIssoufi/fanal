import { BREADCRUMB_SEPARATOR } from '../constants';

/** Between the groups of a title of Storybook. */
const TITLE_SEPARATOR = '/';

/** The name of a component and the groups above it, read from its title. */
export interface ComponentTitle {
  /** Groups of the sidebar above the component, such as « Composants / Actions ». */
  breadcrumb: string;
  /** Name of the component, such as `Button`. */
  name: string;
}

/**
 * Splits the title of the stories of a component into its name and the groups above it.
 *
 * @param title Title in the sidebar, such as `Composants/Actions/Button`.
 * @returns The breadcrumb and the name; empty texts without title, and an empty breadcrumb for a
 * title of one group.
 * @example
 * splitComponentTitle('Composants/Actions/Button');
 * // { breadcrumb: 'Composants / Actions', name: 'Button' }
 */
export function splitComponentTitle(title: string): ComponentTitle {
  const groups = title
    .split(TITLE_SEPARATOR)
    .map((group) => group.trim())
    .filter((group) => group !== '');
  const name = groups.at(-1) ?? '';
  return { breadcrumb: groups.slice(0, -1).join(BREADCRUMB_SEPARATOR), name };
}
