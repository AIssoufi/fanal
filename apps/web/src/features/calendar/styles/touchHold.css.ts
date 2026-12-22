import { style } from '@vanilla-extract/css';

/**
 * A post that a finger may hold: a long press neither opens the menu of the link nor selects its
 * text.
 */
export const touchHold = style({
  WebkitTouchCallout: 'none',
  WebkitUserSelect: 'none',
  userSelect: 'none',
});
