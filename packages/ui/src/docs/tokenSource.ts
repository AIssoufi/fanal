import tokenSource from '../../../../docs/design-system/tokens.json';

/** A token with one value per theme, such as a color: its name, its values and its usage. */
export interface ThemedToken {
  /** Name in `tokens.json`, such as `surface-muted`. */
  name: string;
  /** Value in each theme, by id of theme (`light`, `dark`). */
  value: Readonly<Record<string, string>>;
  /** What the token is for, from `tokens.json`. */
  usage: string;
}

/** A token with one value for both themes, such as a margin or a radius. */
export interface ValueToken {
  /** Name in `tokens.json`, such as `space-4`. */
  name: string;
  /** CSS value, such as `16px`. */
  value: string;
  /** What the token is for, from `tokens.json`. */
  usage: string;
}

/** A text style of `tokens.json`, taken whole: size, line height and weight. */
export interface TypeStyle {
  /** Name in `tokens.json`, such as `display-xl`. */
  name: string;
  /** Font size, such as `32px`. */
  fontSize: string;
  /** Line height, such as `38px`. */
  lineHeight: string;
  /** Font weight, such as `600`. */
  fontWeight: number;
  /** Letter spacing, when the style has one. */
  letterSpacing?: string;
  /** Example written in the style. */
  sample: string;
  /** What the style is for, from `tokens.json`. */
  usage: string;
}

/** A theme of `tokens.json`: its id and its name, such as « Clair ». */
export interface TokenTheme {
  /** Id of the theme, a key of the values of {@link ThemedToken}. */
  id: string;
  /** Name of the theme, such as « Clair ». */
  name: string;
}

/** A group of text styles of `tokens.json`, all in one family. */
export interface TypeGroup {
  /** Name of the group, such as « Titrage ». */
  name: string;
  /** Id of the family of the group, a key of {@link TYPE_FAMILIES}. */
  family: string;
  /** Styles of the group, in their order of `tokens.json`. */
  styles: readonly TypeStyle[];
}

/**
 * Color tokens of `docs/design-system/tokens.json`, in its order. The documentation pages read
 * the file itself, so they change with it; the types check its shape when the kit is compiled.
 */
export const COLOR_TOKENS: readonly ThemedToken[] = tokenSource.color.tokens;

/** Themes of `tokens.json`, light first. */
export const TOKEN_THEMES: readonly TokenTheme[] = tokenSource.color.themes;

/** Font stacks of `tokens.json`, by id of family (`display`, `sans`). */
export const TYPE_FAMILIES: Readonly<Record<string, string>> = tokenSource.type.families;

/** Groups of text styles of `tokens.json`, in its order. */
export const TYPE_GROUPS: readonly TypeGroup[] = tokenSource.type.groups;

/** Margins of `tokens.json` (`space-*`), from the smallest. */
export const SPACING_TOKENS: readonly ValueToken[] = tokenSource.spacing.tokens;

/** Radii of `tokens.json` (`radius-*`), from the smallest. */
export const RADIUS_TOKENS: readonly ValueToken[] = tokenSource.radius.tokens;
