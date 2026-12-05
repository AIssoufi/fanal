import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/**
 * A text that Adam has to write, in semibold on `surfaceSunken`, as the mockups; its 1 px by 6 px
 * inside take `space[1]` across, its radius of 5 px `radius.xs`.
 */
export const placeholder = style({
  paddingInline: vars.space[1],
  borderRadius: vars.radius.xs,
  background: vars.color.surfaceSunken,
  color: vars.color.ink,
  fontWeight: FONT_WEIGHT.semibold,
});
