import { z } from 'zod';

import {
  DEFAULT_LETTER_SPACING,
  GENERATED_HEADER,
  MOTION_PREFIX,
  RADIUS_PREFIX,
  SHADOW_PREFIX,
  SPACE_PREFIX,
  THEME_IDS,
  THEME_VALUES_DOC,
} from './constants.ts';
import { toCamelCase, toContractKey } from './naming.ts';
import type { TextStyleValues, ThemedValues, ThemeId, ThemeValues } from './types.ts';

const tokenNameSchema = z.string().min(1);
const cssValueSchema = z.string().min(1);

/** A token with one value for every theme, such as a color or a shadow. */
const themedTokenSchema = z.object({
  name: tokenNameSchema,
  value: z.object({ light: cssValueSchema, dark: cssValueSchema }),
});

/** A token with the same value in every theme, such as a spacing step. */
const plainTokenSchema = z.object({ name: tokenNameSchema, value: cssValueSchema });

const textStyleSchema = z.object({
  name: tokenNameSchema,
  fontSize: cssValueSchema,
  lineHeight: cssValueSchema,
  fontWeight: z.union([z.number().int().positive(), cssValueSchema]),
  letterSpacing: cssValueSchema.optional(),
});

/** The parts of `tokens.json` that the theme uses; other fields are ignored. */
const tokensSourceSchema = z.object({
  color: z.object({
    themes: z.array(z.object({ id: z.string() })),
    tokens: z.array(themedTokenSchema).min(1),
  }),
  type: z.object({
    families: z.record(z.string(), cssValueSchema),
    groups: z
      .array(z.object({ family: z.string(), styles: z.array(textStyleSchema).min(1) }))
      .min(1),
  }),
  spacing: z.object({ tokens: z.array(plainTokenSchema).min(1) }),
  radius: z.object({ tokens: z.array(plainTokenSchema).min(1) }),
  shadow: z.object({ tokens: z.array(themedTokenSchema).min(1) }),
  motion: z.object({ tokens: z.array(plainTokenSchema).min(1) }),
  size: z.object({ tokens: z.array(plainTokenSchema).min(1) }),
});

/** Content of `tokens.json` once validated. */
type TokensSource = z.infer<typeof tokensSourceSchema>;

/** Parameters of {@link collect}. */
interface CollectParams<Item, Value> {
  /** Token category, used in error messages: `color`, `spacing`. */
  category: string;
  /** Tokens of the category. */
  items: readonly Item[];
  /** Returns the contract key of a token. */
  toKey: (item: Item) => string;
  /** Returns the value of a token. */
  toValue: (item: Item) => Value;
}

/**
 * Turns a list of tokens into an object keyed by contract key.
 *
 * @throws {Error} When two tokens of the category give the same key.
 */
function collect<Item, Value>({
  category,
  items,
  toKey,
  toValue,
}: CollectParams<Item, Value>): Record<string, Value> {
  const values: Record<string, Value> = {};

  for (const item of items) {
    const key = toKey(item);
    if (Object.hasOwn(values, key)) {
      throw new Error(`Duplicate ${category} token "${key}".`);
    }
    values[key] = toValue(item);
  }

  return values;
}

/**
 * Validates the content of `tokens.json`.
 *
 * @throws {Error} When a field the theme needs is missing or has the wrong type, with the path of
 * each problem, or when a theme of the contract is not declared.
 */
function parseSource(source: unknown): TokensSource {
  const result = tokensSourceSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid design tokens:\n${z.prettifyError(result.error)}`);
  }

  const declaredThemes = result.data.color.themes.map((theme) => theme.id);
  const missingTheme = THEME_IDS.find((themeId) => !declaredThemes.includes(themeId));
  if (missingTheme) {
    throw new Error(`Invalid design tokens: theme "${missingTheme}" is not declared.`);
  }

  return result.data;
}

/**
 * Builds the typography styles, each with the font stack of its group.
 *
 * @throws {Error} When a group uses a family that `type.families` does not define.
 */
function buildTextStyles(type: TokensSource['type']): Record<string, TextStyleValues> {
  const styles = type.groups.flatMap((group) => {
    const fontFamily = type.families[group.family];
    if (fontFamily === undefined) {
      throw new Error(`Typography group uses the unknown font family "${group.family}".`);
    }
    return group.styles.map((style) => ({ style, fontFamily }));
  });

  return collect({
    category: 'typography',
    items: styles,
    toKey: ({ style }) => toCamelCase(style.name),
    toValue: ({ style, fontFamily }) => ({
      fontFamily,
      fontSize: style.fontSize,
      lineHeight: style.lineHeight,
      fontWeight: String(style.fontWeight),
      letterSpacing: style.letterSpacing ?? DEFAULT_LETTER_SPACING,
    }),
  });
}

/** Parameters of {@link buildTheme}. */
interface BuildThemeParams {
  /** Validated content of `tokens.json`. */
  source: TokensSource;
  /** Theme whose values are read for themed tokens. */
  themeId: ThemeId;
}

/** Builds the token values of one theme. */
function buildTheme({ source, themeId }: BuildThemeParams): ThemeValues {
  return {
    color: collect({
      category: 'color',
      items: source.color.tokens,
      toKey: (token) => toCamelCase(token.name),
      toValue: (token) => token.value[themeId],
    }),
    shadow: collect({
      category: 'shadow',
      items: source.shadow.tokens,
      toKey: (token) => toContractKey({ name: token.name, prefix: SHADOW_PREFIX }),
      toValue: (token) => token.value[themeId],
    }),
    font: collect({
      category: 'font family',
      items: Object.entries(source.type.families),
      toKey: ([family]) => toCamelCase(family),
      toValue: ([, stack]) => stack,
    }),
    text: buildTextStyles(source.type),
    space: collect({
      category: 'spacing',
      items: source.spacing.tokens,
      toKey: (token) => toContractKey({ name: token.name, prefix: SPACE_PREFIX }),
      toValue: (token) => token.value,
    }),
    radius: collect({
      category: 'radius',
      items: source.radius.tokens,
      toKey: (token) => toContractKey({ name: token.name, prefix: RADIUS_PREFIX }),
      toValue: (token) => token.value,
    }),
    motion: collect({
      category: 'motion',
      items: source.motion.tokens,
      toKey: (token) => toContractKey({ name: token.name, prefix: MOTION_PREFIX }),
      toValue: (token) => token.value,
    }),
    size: collect({
      category: 'size',
      items: source.size.tokens,
      toKey: (token) => toCamelCase(token.name),
      toValue: (token) => token.value,
    }),
  };
}

/**
 * Validates the content of `tokens.json` and builds the token values of each theme.
 *
 * @param source Parsed JSON of `tokens.json`, still untyped.
 * @returns The values of the light and dark themes, with the same keys.
 * @throws {Error} When a token is missing a value for a theme, has the wrong type, or shares its
 * key with another token of its category.
 * @example buildThemeValues(json).dark.color.surface // '#1A1D21'
 */
export function buildThemeValues(source: unknown): ThemedValues {
  const tokens = parseSource(source);

  return {
    light: buildTheme({ source: tokens, themeId: 'light' }),
    dark: buildTheme({ source: tokens, themeId: 'dark' }),
  };
}

/**
 * Renders the TypeScript module that holds the theme values.
 *
 * @param values Values built by {@link buildThemeValues}.
 * @returns The source of `src/generated/tokens.ts`, ending with a newline.
 */
export function renderTokensModule(values: ThemedValues): string {
  const declaration = `export const themeValues = ${JSON.stringify(values, null, 2)} as const;`;

  return `${GENERATED_HEADER}\n\n${THEME_VALUES_DOC}\n${declaration}\n`;
}
