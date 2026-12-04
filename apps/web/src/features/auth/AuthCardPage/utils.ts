import { AUTH_CARD_WIDTHS, DEFAULT_AUTH_CARD_WIDTH } from './constants';
import type { AuthCardWidth } from './types';

/**
 * Gives the width of the card to draw, so that a missing or unknown value still renders a card.
 *
 * @param width Width given to the page, of any kind.
 * @returns The width, or the wide one when it is not a known width.
 * @example getAuthCardWidth('narrow') // "narrow"
 */
export function getAuthCardWidth(width: unknown): AuthCardWidth {
  const isKnownWidth = AUTH_CARD_WIDTHS.some((known) => known === width);
  return isKnownWidth ? (width as AuthCardWidth) : DEFAULT_AUTH_CARD_WIDTH;
}
