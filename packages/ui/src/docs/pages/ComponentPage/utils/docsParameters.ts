import { COLOR_TOKENS, TOKEN_THEMES } from '../../../tokenSource';
import { DEFAULT_VARIANT_COLUMNS, VARIANT_COLUMN_COUNTS } from '../constants';
import type { ComponentUsage, VariantColumnCount } from '../types';

/** What the page of a component reads from `parameters.docs` of its stories, every field set. */
export interface ComponentDocs {
  /** Description under the name; an empty text without one. */
  description: string;
  /** Advice of the « Usage » section, both lists set. */
  usage: Required<ComponentUsage>;
  /** Lines of the « Accessibilité » section. */
  a11y: string[];
  /** Names of the tokens used. */
  tokens: string[];
  /** File of `docs/maquettes` that draws the component; an empty text without one. */
  mockup: string;
  /** Columns of the « Variantes » grid. */
  variantColumns: VariantColumnCount;
}

/** A color shown next to the name of a token of the « Jetons utilisés » section. */
export interface TokenSwatch {
  /** Name of the token, such as `accent`. */
  name: string;
  /** Its color in the light theme, such as `#0F6B60`; an empty text for a token without color. */
  color: string;
}

/**
 * Reads a value as an object, or none.
 *
 * @param value A value of the parameters.
 * @returns The object, or an empty object for anything else.
 */
function toRecord(value: unknown): Record<string, unknown> {
  const isRecord = typeof value === 'object' && value !== null && !Array.isArray(value);
  return isRecord ? (value as Record<string, unknown>) : {};
}

/**
 * Reads a text that is not blank.
 *
 * @param value A value of the parameters.
 * @returns The text, trimmed, or an empty text.
 */
function toText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Reads a list of texts, leaving out what is not a text or is blank.
 *
 * @param value A value of the parameters.
 * @returns The texts, trimmed; an empty list for anything but a list.
 */
function toTexts(value: unknown): string[] {
  return Array.isArray(value) ? value.map(toText).filter((text) => text !== '') : [];
}

/**
 * Tells whether a value is a number of columns of the « Variantes » grid.
 *
 * @param value A value of the parameters.
 * @returns Whether it is one of {@link VARIANT_COLUMN_COUNTS}.
 */
function isVariantColumnCount(value: unknown): value is VariantColumnCount {
  return VARIANT_COLUMN_COUNTS.some((count) => count === value);
}

/**
 * Reads the fields of `parameters.docs` that the page of a component shows, whatever their shape:
 * a missing or malformed field reads as empty, so the page leaves its section out rather than
 * break.
 *
 * @param docs `parameters.docs` of the stories of the component.
 * @returns The fields, each set.
 * @example
 * readComponentDocs({ a11y: ['Élément `button` natif.'], variantColumns: 2 }).variantColumns; // 2
 */
export function readComponentDocs(docs: unknown): ComponentDocs {
  const fields = toRecord(docs);
  const usage = toRecord(fields.usage);
  const { variantColumns } = fields;
  return {
    description: toText(toRecord(fields.description).component),
    usage: { do: toTexts(usage.do), dont: toTexts(usage.dont) },
    a11y: toTexts(fields.a11y),
    tokens: [...new Set(toTexts(fields.tokens))],
    mockup: toText(fields.mockup),
    variantColumns: isVariantColumnCount(variantColumns) ? variantColumns : DEFAULT_VARIANT_COLUMNS,
  };
}

/**
 * Finds the color of a token in the light theme, the one of the documentation pages, for the dot
 * next to its name.
 *
 * @param name Name of a token of `tokens.json`, such as `accent` or `radius-md`.
 * @returns The name and its light color; an empty color for a token that is not a color.
 * @example
 * toTokenSwatch('accent'); // { name: 'accent', color: '#0F6B60' }
 */
export function toTokenSwatch(name: string): TokenSwatch {
  const lightThemeId = TOKEN_THEMES[0]?.id ?? '';
  const token = COLOR_TOKENS.find((colorToken) => colorToken.name === name);
  return { name, color: token?.value[lightThemeId] ?? '' };
}
