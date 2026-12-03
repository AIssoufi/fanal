import { CARD_HEADING_TAGS, DEFAULT_HEADING_LEVEL } from './constants';
import type { CardHeadingLevel, CardHeadingTag } from './types';

/**
 * Tells whether a value is a level that a card title supports.
 *
 * @param level Any value.
 * @returns `true` for `2` and `3`.
 */
export function isCardHeadingLevel(level: unknown): level is CardHeadingLevel {
  return typeof level === 'number' && Object.hasOwn(CARD_HEADING_TAGS, level);
}

/**
 * Gives the heading element of a card title, falling back to `h2` for an unknown level.
 *
 * @param level Level of the title.
 * @returns `h2` or `h3`.
 */
export function getCardHeadingTag(level: unknown): CardHeadingTag {
  return CARD_HEADING_TAGS[isCardHeadingLevel(level) ? level : DEFAULT_HEADING_LEVEL];
}
