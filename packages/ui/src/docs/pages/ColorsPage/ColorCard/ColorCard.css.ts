import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { BORDER_WIDTH, FONT_WEIGHT } from '../../../../styles/constants';
import { lineClamp } from '../../../../styles/lineClamp';
import { CODE_FONT_FAMILY } from '../../../constants';
import { SWATCH_HEIGHT_PX, USAGE_LINES } from './constants';

/** The card: the colors on top, the name, the code, the values and the usage under them. */
export const card = style({
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  borderRadius: vars.radius.lg,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  background: vars.color.surface,
});

/** The halves of color, light on the left, dark on the right. */
export const swatches = style({
  display: 'flex',
  height: SWATCH_HEIGHT_PX,
});

/** One half of color. */
export const swatch = style({ flex: 1 });

/** The texts of the card. */
export const body = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  padding: vars.space[3],
});

/** Name of the token in `tokens.json`. */
export const name = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
});

/** Name of the color in the code. */
export const code = style({
  ...vars.text.caption,
  fontFamily: CODE_FONT_FAMILY,
  color: vars.color.inkMuted,
});

/** Values of the themes. */
export const values = style({
  ...vars.text.caption,
  fontFamily: CODE_FONT_FAMILY,
  color: vars.color.inkSoft,
});

/** Usage of the token, two lines at most. */
export const usage = style({
  ...vars.text.caption,
  ...lineClamp(USAGE_LINES),
  color: vars.color.inkMuted,
});
