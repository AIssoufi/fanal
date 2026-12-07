/** Numbers from zero to twenty in words, in their masculine form; index = number. */
const NUMBER_WORDS = [
  'zéro',
  'un',
  'deux',
  'trois',
  'quatre',
  'cinq',
  'six',
  'sept',
  'huit',
  'neuf',
  'dix',
  'onze',
  'douze',
  'treize',
  'quatorze',
  'quinze',
  'seize',
  'dix-sept',
  'dix-huit',
  'dix-neuf',
  'vingt',
] as const;

/** « une », the feminine form of one. */
const FEMININE_ONE = 'une';

/** Between the last two items of a list. */
const LAST_SEPARATOR = ' et ';

/** Between the other items of a list. */
const SEPARATOR = ', ';

/** Parameters of {@link formatCountInWords}. */
export interface FormatCountInWordsParams {
  /** Number of things. */
  count: number;
  /** Name of one thing, such as `famille`. */
  singular: string;
  /** Name of several things, such as `familles`. */
  plural: string;
  /** Whether the name is feminine, for « une ». */
  isFeminine?: boolean;
}

/**
 * Joins items as a French sentence lists them: commas, then « et » before the last one.
 *
 * @param items The items.
 * @returns The list, such as `16, 20 et 24`.
 * @example
 * joinWithAnd(['600', '700']); // '600 et 700'
 */
export function joinWithAnd(items: readonly string[]): string {
  if (items.length <= 1) {
    return items.join('');
  }
  return `${items.slice(0, -1).join(SEPARATOR)}${LAST_SEPARATOR}${String(items.at(-1))}`;
}

/**
 * Writes a number of things in words up to twenty, in figures beyond, as the pages of the
 * Storybook write « Deux familles et douze styles ».
 *
 * @param params The number and the name of the things.
 * @returns The count, such as `douze styles`; a count that is not a whole number of zero or more
 * counts as zero.
 * @example
 * formatCountInWords({ count: 2, singular: 'famille', plural: 'familles', isFeminine: true });
 * // 'deux familles'
 */
export function formatCountInWords({
  count,
  singular,
  plural,
  isFeminine = false,
}: FormatCountInWordsParams): string {
  const isCount = Number.isInteger(count) && count >= 0;
  const safeCount = isCount ? count : 0;
  const name = safeCount === 1 ? singular : plural;
  const isFeminineOne = safeCount === 1 && isFeminine;
  if (isFeminineOne) {
    return `${FEMININE_ONE} ${name}`;
  }
  return `${NUMBER_WORDS[safeCount] ?? String(safeCount)} ${name}`;
}

/**
 * Puts the first letter of a text in capitals.
 *
 * @param text The text.
 * @returns The text, such as `Deux familles`.
 */
export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
