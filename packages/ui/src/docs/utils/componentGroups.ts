/** An order of the sidebar: names, each followed by the order of its children. */
export type SidebarOrder = readonly (string | SidebarOrder)[];

/** A group of components of the sidebar, such as Actions. */
export interface ComponentGroup {
  /** Name of the group, such as « Actions ». */
  name: string;
  /** Title of the first component of the group, such as `Composants/Actions/Button`. */
  firstTitle: string;
  /** Names of the components of the group, in the order of the sidebar. */
  components: string[];
}

/** Parameters of {@link listComponentGroups}. */
export interface ListComponentGroupsParams {
  /** Titles of the story files, such as `Composants/Actions/Button`. */
  titles: readonly (string | null | undefined)[];
  /** First group of the titles of the components, such as `Composants`. */
  root: string;
  /** Order of the sidebar. */
  order: SidebarOrder;
}

/** Parameters of {@link childOrder}. */
export interface ChildOrderParams {
  /** Order of the sidebar, or of one of its groups. */
  order: SidebarOrder;
  /** Name of an entry of that order. */
  name: string;
}

/** Between the groups of a title. */
const TITLE_SEPARATOR = '/';

/** Number of groups of the title of a component: root, group, name. */
const COMPONENT_TITLE_DEPTH = 3;

/**
 * Reads the order of the children of an entry: the list that follows its name.
 *
 * @param params The order and the name.
 * @returns The names of the children, or an empty list.
 */
export function childOrder({ order, name }: ChildOrderParams): SidebarOrder {
  const next = order[order.indexOf(name) + 1];
  const hasChildren = order.includes(name) && typeof next === 'object';
  return hasChildren ? next : [];
}

/** Parameters of {@link sortByOrder}. */
interface SortByOrderParams {
  /** Names to sort. */
  names: readonly string[];
  /** Order of the names. */
  order: SidebarOrder;
}

/**
 * Sorts names by their place in an order, the names it misses at the end, in their order.
 *
 * @param params The names and the order.
 * @returns The sorted names.
 */
function sortByOrder({ names, order }: SortByOrderParams): string[] {
  const rank = (name: string): number => {
    const index = order.indexOf(name);
    return index === -1 ? Number.POSITIVE_INFINITY : index;
  };
  return [...names].sort((first, second) => rank(first) - rank(second));
}

/**
 * Lists the groups of components from the titles of the story files, in the order of the sidebar,
 * so the Accueil page counts the components that exist instead of a number written by hand.
 *
 * @param params The titles, the root and the order.
 * @returns The groups with their components; a title out of the root, or of another depth, is
 * left out, and a component of several story files counts once.
 * @example
 * listComponentGroups({
 *   titles: ['Composants/Actions/Button'],
 *   root: 'Composants',
 *   order: STORY_ORDER,
 * });
 * // [{ name: 'Actions', firstTitle: 'Composants/Actions/Button', components: ['Button'] }]
 */
export function listComponentGroups({
  titles,
  root,
  order,
}: ListComponentGroupsParams): ComponentGroup[] {
  const componentsByGroup = new Map<string, Set<string>>();
  for (const title of titles) {
    const groups = (title ?? '').split(TITLE_SEPARATOR).map((group) => group.trim());
    const [titleRoot, group = '', component = ''] = groups;
    const isComponentTitle =
      titleRoot === root &&
      groups.length === COMPONENT_TITLE_DEPTH &&
      group !== '' &&
      component !== '';
    if (!isComponentTitle) {
      continue;
    }
    const components = componentsByGroup.get(group) ?? new Set<string>();
    components.add(component);
    componentsByGroup.set(group, components);
  }

  const rootOrder = childOrder({ order, name: root });
  return sortByOrder({ names: [...componentsByGroup.keys()], order: rootOrder }).map((name) => {
    const components = sortByOrder({
      names: [...(componentsByGroup.get(name) ?? [])],
      order: childOrder({ order: rootOrder, name }),
    });
    const [firstComponent = ''] = components;
    return {
      name,
      firstTitle: [root, name, firstComponent].join(TITLE_SEPARATOR),
      components,
    };
  });
}
