import type { TypeStyle, ValueToken } from '../tokenSource';

/** Between the words of a token name, such as `surface-muted`. */
const NAME_SEPARATOR = '-';

/** A CSS length in pixels, such as `16px` or `1.5px`. */
const PIXEL_VALUE_PATTERN = /^(\d+(?:\.\d+)?)px$/;

/** Quotes around a font name that holds a space, such as `"Space Grotesk"`. */
const FONT_NAME_QUOTES = /^["']|["']$/g;

/** Between the fonts of a stack. */
const FONT_STACK_SEPARATOR = ',';

/** A key of `vars` that is a plain name, such as `xl`, and needs no brackets. */
const IDENTIFIER_PATTERN = /^[A-Za-z_$][\w$]*$/;

/** A key of `vars` that is a whole number, such as the `4` of `vars.space[4]`. */
const NUMBER_KEY_PATTERN = /^\d+$/;

/** Radius of the pills, left out of the range of the radii: it is not a corner size. */
const PILL_RADIUS_TOKEN = 'radius-full';

/** Smallest and largest of a list of lengths, in pixels. */
export interface PixelRange {
  /** Smallest length, in pixels. */
  min: number;
  /** Largest length, in pixels. */
  max: number;
}

/**
 * Turns a token name of `tokens.json` into its key in `vars`, as `@fanal/tokens` does.
 *
 * @param name Token name, such as `surface-muted`.
 * @returns The key, such as `surfaceMuted`; an empty name gives an empty key.
 * @example
 * toCamelCase('on-accent-tint'); // 'onAccentTint'
 */
export function toCamelCase(name: string): string {
  const [first = '', ...rest] = name.split(NAME_SEPARATOR).filter((word) => word !== '');
  return first + rest.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join('');
}

/**
 * Writes the size, the line height and the weight of a text style, as the scale of the
 * Typographie page shows them.
 *
 * @param style The text style.
 * @returns The line, such as `32px / 38px · 600`.
 * @example
 * formatTypeStyleMeta({ fontSize: '14px', lineHeight: '21px', fontWeight: 400 });
 * // '14px / 21px · 400'
 */
export function formatTypeStyleMeta(
  style: Pick<TypeStyle, 'fontSize' | 'lineHeight' | 'fontWeight'>,
): string {
  return `${style.fontSize} / ${style.lineHeight} · ${String(style.fontWeight)}`;
}

/**
 * Reads a length in pixels.
 *
 * @param value CSS length, such as `16px`.
 * @returns The number of pixels, or undefined for any other value (`999px` is read as 999).
 */
export function pixelsOf(value: string): number | undefined {
  const match = PIXEL_VALUE_PATTERN.exec(value.trim());
  return match?.[1] === undefined ? undefined : Number(match[1]);
}

/**
 * Finds the smallest and the largest of a list of lengths in pixels, other values left out.
 *
 * @param values CSS lengths.
 * @returns The range, or undefined when no value is in pixels.
 * @example
 * pixelRange(['8px', '4px', '40px']); // { min: 4, max: 40 }
 */
export function pixelRange(values: readonly string[]): PixelRange | undefined {
  const pixels = values.map(pixelsOf).filter((value) => value !== undefined);
  if (pixels.length === 0) {
    return undefined;
  }
  return { min: Math.min(...pixels), max: Math.max(...pixels) };
}

/**
 * Lists the weights that a family takes, from the lightest, each once.
 *
 * @param styles The text styles of the family.
 * @returns The weights, such as `[400, 600]`.
 */
export function listFontWeights(styles: readonly Pick<TypeStyle, 'fontWeight'>[]): number[] {
  return [...new Set(styles.map((style) => style.fontWeight))].sort(
    (first, second) => first - second,
  );
}

/**
 * Reads the name of the first font of a stack.
 *
 * @param stack Font stack, such as `"Space Grotesk", system-ui, sans-serif`.
 * @returns The name, such as `Space Grotesk`.
 */
export function familyName(stack: string): string {
  const [first = ''] = stack.split(FONT_STACK_SEPARATOR);
  return first.trim().replace(FONT_NAME_QUOTES, '');
}

/** Parameters of {@link formatVarsPath}. */
export interface FormatVarsPathParams {
  /** Token name, such as `space-4` or `radius-2xl`. */
  name: string;
  /** Group of `vars` and start of the names of its tokens, such as `space` or `radius`. */
  group: string;
}

/** Parameters of {@link formatSpacingSummary}. */
export interface FormatSpacingSummaryParams {
  /** Margins of `tokens.json`. */
  spacing: readonly ValueToken[];
  /** Radii of `tokens.json`. */
  radii: readonly ValueToken[];
}

/**
 * Writes how the code reads a margin or a radius in `vars`, as `@fanal/tokens` names it.
 *
 * @param params The name and the group.
 * @returns The path, such as `vars.space[4]`, `vars.radius.xl` or `vars.radius['2xl']`.
 * @example
 * formatVarsPath({ name: 'space-4', group: 'space' }); // 'vars.space[4]'
 */
export function formatVarsPath({ name, group }: FormatVarsPathParams): string {
  const prefix = `${group}${NAME_SEPARATOR}`;
  const key = name.startsWith(prefix) ? name.slice(prefix.length) : name;
  if (NUMBER_KEY_PATTERN.test(key)) {
    return `vars.${group}[${key}]`;
  }
  return IDENTIFIER_PATTERN.test(key) ? `vars.${group}.${key}` : `vars.${group}['${key}']`;
}

/**
 * Sums up the margins and the radii as the Accueil page writes it: « Échelle de 4 à 40 px,
 * rayons de 5 à 18 px. ». The radius of the pills is left out.
 *
 * @param params The margins and the radii.
 * @returns The sentence; a part without a length in pixels is left out, and an empty text
 * without any.
 */
export function formatSpacingSummary({ spacing, radii }: FormatSpacingSummaryParams): string {
  const spaceRange = pixelRange(spacing.map((token) => token.value));
  const radiusRange = pixelRange(
    radii.filter((token) => token.name !== PILL_RADIUS_TOKEN).map((token) => token.value),
  );
  const parts = [
    spaceRange && `échelle de ${String(spaceRange.min)} à ${String(spaceRange.max)} px`,
    radiusRange && `rayons de ${String(radiusRange.min)} à ${String(radiusRange.max)} px`,
  ].filter((part) => part !== undefined);
  if (parts.length === 0) {
    return '';
  }
  const sentence = parts.join(', ');
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;
}
