import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { recipe } from '@vanilla-extract/recipes';

/**
 * Role in a pill, by `admin`: the accent tint for an admin, `surfaceSunken` for the others. Its
 * 28 px of height take 24 px, as the status pills.
 */
export const rolePill = recipe({
  base: {
    ...vars.text.caption,
    fontWeight: FONT_WEIGHT.semibold,
    display: 'inline-flex',
    alignItems: 'center',
    height: vars.space[6],
    paddingInline: vars.space[3],
    borderRadius: vars.radius.full,
    background: vars.color.surfaceSunken,
    color: vars.color.inkSoft,
    whiteSpace: 'nowrap',
  },
  variants: {
    admin: {
      true: { background: vars.color.accentTint, color: vars.color.onAccentTint },
      false: {},
    },
  },
});
