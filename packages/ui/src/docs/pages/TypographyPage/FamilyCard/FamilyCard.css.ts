import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { BORDER_WIDTH, FONT_WEIGHT } from '../../../../styles/constants';
import { CODE_FONT_FAMILY } from '../../../constants';

/** The card of a family. */
export const card = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  padding: vars.space[5],
  borderRadius: vars.radius.xl,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
});

/** « Aa Bb 123 » in the family, at the size of a page title. */
export const sample = style({
  fontSize: vars.text.displayXl.fontSize,
  lineHeight: vars.text.displayXl.lineHeight,
  fontWeight: FONT_WEIGHT.semibold,
});

/** Name of the family. */
export const name = style({
  ...vars.text.bodyLg,
  fontWeight: FONT_WEIGHT.semibold,
});

/** What the family is for, and its weights. */
export const usage = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  color: vars.color.inkMuted,
});

/** Name of the family in the code. */
export const code = style({
  ...vars.text.caption,
  fontFamily: CODE_FONT_FAMILY,
  color: vars.color.inkMuted,
});
