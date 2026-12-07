import { joinWithAnd } from './frenchText';

/** Decimal separator of French numbers. */
const FRENCH_DECIMAL_SEPARATOR = ',';

/** Parameters of {@link formatIconSummary}. */
export interface FormatIconSummaryParams {
  /** Stroke width of the icons, in grid units. */
  strokeWidth: number;
  /** Sizes at which the kit draws its icons, in pixels. */
  sizes: readonly number[];
}

/**
 * Writes a number as French does, with a decimal comma.
 *
 * @param value The number.
 * @returns The number, such as `1,8`.
 */
export function formatFrenchNumber(value: number): string {
  return String(value).replace('.', FRENCH_DECIMAL_SEPARATOR);
}

/**
 * Sums up the icons as the Accueil page writes it: « Trait de 1,8, en 16, 20 et 24 px. ».
 *
 * @param params The stroke width and the sizes.
 * @returns The sentence; without sizes, the stroke alone.
 * @example
 * formatIconSummary({ strokeWidth: 1.8, sizes: [16, 20, 24] });
 * // 'Trait de 1,8, en 16, 20 et 24 px.'
 */
export function formatIconSummary({ strokeWidth, sizes }: FormatIconSummaryParams): string {
  const stroke = `Trait de ${formatFrenchNumber(strokeWidth)}`;
  if (sizes.length === 0) {
    return `${stroke}.`;
  }
  return `${stroke}, en ${joinWithAnd(sizes.map(String))} px.`;
}

/**
 * Sums up the colors as the Accueil page writes it: « 36 jetons, clair et sombre, avec leur
 * usage. ».
 *
 * @param count Number of color tokens.
 * @returns The sentence.
 */
export function formatColorSummary(count: number): string {
  return `${String(count)} jetons, clair et sombre, avec leur usage.`;
}
