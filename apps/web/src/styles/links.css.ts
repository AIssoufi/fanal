import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/**
 * A link inside a text, in the accent color of the mockups (#0F6B60), darker on hover, and
 * underlined as the browser does.
 */
export const textLink = style({
  color: vars.color.accent,
  selectors: {
    '&:hover': { color: vars.color.accentStrong },
  },
});
