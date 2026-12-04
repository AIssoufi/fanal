import type { AUTH_CARD_WIDTHS } from './constants';

/** Width of the card of a page without navigation, one of {@link AUTH_CARD_WIDTHS}. */
export type AuthCardWidth = (typeof AUTH_CARD_WIDTHS)[number];
