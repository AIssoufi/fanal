import { vars } from '@fanal/tokens';

/**
 * Width of the keyboard focus ring. The design system sets it in its accessibility rules
 * ("anneau de 2 px en accent décalé de 2 px") rather than as a token.
 */
export const FOCUS_RING_WIDTH = '2px';

/** Gap between an element and its keyboard focus ring, from the same rule. */
export const FOCUS_RING_OFFSET = '2px';

/** Width of the borders of cards, fields and buttons; the tokens have no border widths. */
export const BORDER_WIDTH = '1px';

/** Width of the thicker borders: account chips and dashed buttons. */
export const BORDER_WIDTH_STRONG = '1.5px';

/** Width of the outline of a post held or just moved, and of the day it aims at (22 December 2026). */
export const MOVE_OUTLINE_WIDTH = '2px';

/** Media query of the users who ask for less motion: animations stop for them. */
export const REDUCED_MOTION_MEDIA = '(prefers-reduced-motion: reduce)';

/** Opacity of a disabled control, from the reference CSS of the design system. */
export const DISABLED_OPACITY = '0.5';

/**
 * Font weights, read from the text styles of the tokens, which have no weight scale of their own:
 * `body` is regular, `label` semibold ("boutons en 600" in the design system), `wordmark` bold.
 */
export const FONT_WEIGHT = {
  regular: vars.text.body.fontWeight,
  semibold: vars.text.label.fontWeight,
  bold: vars.text.wordmark.fontWeight,
} as const;
