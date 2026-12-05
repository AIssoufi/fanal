import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { BAR_MAX_WIDTH, CHART_HEIGHT, PAST_BAR_OPACITY } from './constants';

/** Bars side by side on a baseline, 10 px apart (`space[3]`). */
export const figure = style({
  margin: 0,
  height: CHART_HEIGHT,
  display: 'flex',
  alignItems: 'flex-end',
  gap: vars.space[3],
  paddingBottom: vars.space[1],
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.border}`,
});

/** Column of a bar, with its value above it. */
export const column = style({
  flex: 1,
  minWidth: 0,
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: vars.space[2],
});

/** Interactions of a bar. */
export const value = style({
  ...vars.text.micro,
  color: vars.color.inkSoft,
});

/**
 * Bar in the accent, the last one strong and the others light, as in the mockup. Its height comes
 * from its value, in its `style`.
 */
export const barRecipe = recipe({
  base: {
    width: '100%',
    maxWidth: BAR_MAX_WIDTH,
    borderRadius: `${vars.radius.xs} ${vars.radius.xs} 0 0`,
    background: vars.color.accent,
  },
  variants: {
    current: {
      true: {},
      false: { opacity: PAST_BAR_OPACITY },
    },
  },
});

/** Labels under the bars, 8 px under the baseline. */
export const labels = style({
  display: 'flex',
  gap: vars.space[3],
  marginTop: `calc(-1 * ${vars.space[2]})`,
});

/** Day or week of a bar. */
export const label = style({
  ...vars.text.micro,
  flex: 1,
  minWidth: 0,
  textAlign: 'center',
  fontWeight: FONT_WEIGHT.regular,
  color: vars.color.inkMuted,
});
