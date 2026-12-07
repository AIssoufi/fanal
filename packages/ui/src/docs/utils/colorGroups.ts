import type { ThemedToken } from '../tokenSource';

/** Between the words of a token name. */
const NAME_SEPARATOR = '-';

/** A group of the Couleurs page: its title and the start of the names of its tokens. */
export interface ColorGroup {
  /** Title of the group, such as « Surfaces et bordures ». */
  title: string;
  /** Starts of token names that fall in the group, such as `on-accent` for `on-accent-tint`. */
  prefixes: readonly string[];
}

/** A group of the Couleurs page with its tokens. */
export interface ColorTokenGroup {
  /** Title of the group. */
  title: string;
  /** Tokens of the group, in their order of `tokens.json`. */
  tokens: ThemedToken[];
}

/** Parameters of {@link groupColorTokens}. */
export interface GroupColorTokensParams {
  /** Color tokens, in their order of `tokens.json`. */
  tokens: readonly ThemedToken[];
  /** Groups, in their order on the page; the first one takes the tokens of no group. */
  groups: readonly ColorGroup[];
}

/** Parameters of {@link findColorGroup}. */
export interface FindColorGroupParams {
  /** Token name, such as `danger-border`. */
  name: string;
  /** Groups, in their order on the page. */
  groups: readonly ColorGroup[];
}

/** Parameters of {@link startsWithWord}. */
export interface StartsWithWordParams {
  /** Token name, such as `on-nav-muted`. */
  name: string;
  /** Start of a name, such as `on-nav`. */
  prefix: string;
}

/**
 * Tells whether a token name starts with a prefix, as a whole word: `on-nav` takes `on-nav-muted`
 * but not `on-navy`.
 *
 * @param params The name and the prefix.
 * @returns Whether the name starts with the prefix.
 */
export function startsWithWord({ name, prefix }: StartsWithWordParams): boolean {
  return name === prefix || name.startsWith(prefix + NAME_SEPARATOR);
}

/**
 * Finds the group of a token: the first one that holds one of its prefixes.
 *
 * @param params The name and the groups.
 * @returns The title of the group, or undefined when no group holds the name.
 */
export function findColorGroup({ name, groups }: FindColorGroupParams): string | undefined {
  return groups.find((group) => group.prefixes.some((prefix) => startsWithWord({ name, prefix })))
    ?.title;
}

/**
 * Sorts the color tokens into the groups of the Couleurs page. A token that no group names
 * joins the first group, so a new token of `tokens.json` shows before it is filed. Groups without
 * a token are left out.
 *
 * @param params The tokens and the groups.
 * @returns The groups with their tokens, in the order of the page.
 * @example
 * groupColorTokens({ tokens: COLOR_TOKENS, groups: COLOR_GROUPS })[0].title;
 * // 'Surfaces et bordures'
 */
export function groupColorTokens({ tokens, groups }: GroupColorTokensParams): ColorTokenGroup[] {
  const [firstGroup] = groups;
  if (firstGroup === undefined) {
    return [];
  }
  const sorted = groups.map((group) => ({ title: group.title, tokens: [] as ThemedToken[] }));
  for (const token of tokens) {
    const title = findColorGroup({ name: token.name, groups }) ?? firstGroup.title;
    sorted.find((group) => group.title === title)?.tokens.push(token);
  }
  return sorted.filter((group) => group.tokens.length > 0);
}
