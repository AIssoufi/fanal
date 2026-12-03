import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { FONT_WEIGHT } from '../../styles/constants';

/**
 * Pill of a character count, by `over`: the `fn-counter` class of the reference CSS. Its 30 px
 * height takes the nearest token, 32 px, and its 500 weight the regular one.
 */
export const counterRecipe = recipe({
  base: {
    ...vars.text.label,
    fontWeight: FONT_WEIGHT.regular,
    display: 'inline-flex',
    alignItems: 'center',
    gap: vars.space[2],
    height: vars.space[8],
    paddingBlock: 0,
    paddingInline: vars.space[3],
    borderRadius: vars.radius.full,
    background: vars.color.surfaceSunken,
    color: vars.color.inkSoft,
    whiteSpace: 'nowrap',
  },
  variants: {
    over: {
      true: { background: vars.color.dangerTint, color: vars.color.danger },
      false: {},
    },
  },
});

/** Name of the network, in front of the count. */
export const network = style({
  fontWeight: FONT_WEIGHT.semibold,
});
