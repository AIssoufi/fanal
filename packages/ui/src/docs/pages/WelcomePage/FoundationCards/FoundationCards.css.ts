import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { BORDER_WIDTH, FONT_WEIGHT } from '../../../../styles/constants';
import { FOUNDATION_COLUMNS, FOUNDATION_PREVIEW_HEIGHT_PX } from './constants';

/** The four cards, side by side. */
export const grid = style({
  gridTemplateColumns: `repeat(${String(FOUNDATION_COLUMNS)}, minmax(0, 1fr))`,
});

/** Inside of a card: the drawing, then the name and the text. */
export const card = style({ gap: vars.space[3] });

/** Drawing of the page, on the page background. */
export const preview = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.space[2],
  height: FOUNDATION_PREVIEW_HEIGHT_PX,
  borderRadius: vars.radius.md,
  background: vars.color.ground,
  color: vars.color.ink,
});

/** A color of the card of the colors. */
export const swatch = style({
  width: vars.size.badgeSm,
  height: vars.size.badgeSm,
  borderRadius: vars.radius.sm,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
});

/** « Aa » in a family. */
export const typeSample = style({
  fontSize: vars.text.displayXl.fontSize,
  lineHeight: vars.text.displayXl.lineHeight,
});

/** « Aa » in the title family. */
export const displaySample = style({
  fontFamily: vars.font.display,
  fontWeight: FONT_WEIGHT.semibold,
});

/** A square as large as a margin. */
export const spacingSquare = style({
  borderRadius: vars.radius.xs,
  background: vars.color.accent,
});
