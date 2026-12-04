import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { recipe } from '@vanilla-extract/recipes';

/**
 * Initials in a signal-colored circle, by `size`: `md` (36 px) for the workspace in the sidebar,
 * `lg` (44 px) for the profile in the tablet rail and on the profile page.
 */
export const avatarRecipe = recipe({
  base: {
    ...vars.text.label,
    fontWeight: FONT_WEIGHT.bold,
    flex: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: vars.size.controlSm,
    height: vars.size.controlSm,
    borderRadius: vars.radius.full,
    background: vars.color.signal,
    color: vars.color.onSignal,
  },
  variants: {
    size: {
      md: {},
      lg: {
        ...vars.text.body,
        fontWeight: FONT_WEIGHT.bold,
        width: vars.size.controlLg,
        height: vars.size.controlLg,
      },
    },
  },
});
