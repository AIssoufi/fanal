import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Link of the mockups: semibold, in the accent color, darker on hover, at the size around it. */
export const link = style({
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.accent,
  selectors: {
    '&:hover': { color: vars.color.accentStrong },
  },
});
