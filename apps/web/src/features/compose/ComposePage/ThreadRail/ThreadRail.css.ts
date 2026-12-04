import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { THREAD_LINE_WIDTH } from './constants';

/** Column of the number, with the line down to the next message. */
export const rail = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  flex: 'none',
});

/**
 * Number of a message in a round mark: dark for the text of the post, tinted for the replies. The
 * 28 and 30 px of the mockups take the closest size, 32 px.
 */
export const numberRecipe = recipe({
  base: {
    ...vars.text.caption,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: vars.size.badgeMd,
    height: vars.size.badgeMd,
    borderRadius: vars.radius.full,
    fontWeight: FONT_WEIGHT.bold,
  },
  variants: {
    main: {
      true: { background: vars.color.ink, color: vars.color.surface },
      false: { background: vars.color.accentTint, color: vars.color.ink },
    },
  },
});

/** Line down to the next message. */
export const line = style({
  flex: 1,
  width: THREAD_LINE_WIDTH,
  marginBlock: vars.space[1],
  background: vars.color.border,
});
