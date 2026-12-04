import { vars } from '@fanal/tokens';
import { BORDER_WIDTH_STRONG, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

/**
 * Card of a role, by `checked`: the 12 by 14 px of the mockup take `space[3]` and `space[4]`; the
 * picked card takes the accent border, and its #F7F8F6 the closest token, `surfaceMuted`.
 */
export const option = recipe({
  base: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: vars.space[3],
    padding: `${vars.space[3]} ${vars.space[4]}`,
    border: `${BORDER_WIDTH_STRONG} solid ${vars.color.border}`,
    borderRadius: vars.radius.lg,
    background: vars.color.surface,
    cursor: 'pointer',
  },
  variants: {
    checked: {
      true: { borderColor: vars.color.accent, background: vars.color.surfaceMuted },
      false: {},
    },
  },
});

/** Native radio button, 18 px as in the mockup (`badge-xs`), in the accent color. */
export const radio = style({
  flex: 'none',
  width: vars.size.badgeXs,
  height: vars.size.badgeXs,
  margin: 0,
  accentColor: vars.color.accent,
  cursor: 'pointer',
});

/** Name of the role above what it allows. */
export const text = style({
  display: 'flex',
  flexDirection: 'column',
});

/** Name of the role. */
export const label = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.ink,
});

/** What the role allows, in 13 px as in the mockup. */
export const description = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  color: vars.color.inkMuted,
});
