import { style } from '@vanilla-extract/css';

/**
 * A post that a finger may hold: a long press neither opens the menu of the link nor selects its
 * text. The whole page takes it while a post is held, since the page may change under the finger:
 * Safari would show its selection loupe over the text that comes there.
 */
export const touchHold = style({
  WebkitTouchCallout: 'none',
  WebkitUserSelect: 'none',
  userSelect: 'none',
});
