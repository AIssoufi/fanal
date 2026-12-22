/** Theme ids declared by `tokens.json`, in the order of its `color.themes` list. */
export type ThemeId = 'light' | 'dark';

/** CSS values of one typography style, one CSS variable each in the theme contract. */
export interface TextStyleValues {
  /** Font stack, taken from the family of the style's group. */
  fontFamily: string;
  /** Font size, with its unit. */
  fontSize: string;
  /** Line height, with its unit. */
  lineHeight: string;
  /** Numeric weight, as a string so it fits a CSS variable. */
  fontWeight: string;
  /** Letter spacing, `normal` when the token sets none. */
  letterSpacing: string;
}

/**
 * Values of every design token for one theme, as CSS strings. Its shape is the shape of the
 * vanilla-extract theme contract: one group per token category, camelCase keys.
 */
export interface ThemeValues {
  /** Colors, keyed by token name: `surfaceMuted` for `surface-muted`. */
  color: Record<string, string>;
  /** Box shadows, keyed without the `shadow-` prefix. */
  shadow: Record<string, string>;
  /** Font stacks, keyed by family: `display`, `sans`. */
  font: Record<string, string>;
  /** Typography styles, keyed by style name: `displayXl`, `body`. */
  text: Record<string, TextStyleValues>;
  /** Spacing steps, keyed without the `space-` prefix: `1`, `10`. */
  space: Record<string, string>;
  /** Corner radii, keyed without the `radius-` prefix: `sm`, `2xl`. */
  radius: Record<string, string>;
  /** Durations and curve of the movements, keyed without the `motion-` prefix: `fast`, `ease`. */
  motion: Record<string, string>;
  /** Component sizes, keyed by token name: `controlLg`, `sidebarWidth`. */
  size: Record<string, string>;
}

/** Token values of every theme. */
export type ThemedValues = Record<ThemeId, ThemeValues>;
