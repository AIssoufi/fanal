import { vars } from '@fanal/tokens';
import { style, styleVariants } from '@vanilla-extract/css';

import { BORDER_WIDTH, FONT_WEIGHT } from '../../../../styles/constants';
import { CODE_FONT_FAMILY } from '../../../constants';

/** The rounded frame of the table; a table wider than the page scrolls inside it. */
export const frame = style({
  overflowX: 'auto',
  borderRadius: vars.radius.lg,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
});

/** The table. */
export const table = style({
  ...vars.text.label,
  width: '100%',
  borderCollapse: 'collapse',
  fontWeight: FONT_WEIGHT.regular,
});

/** A header of a column, on the page ground. */
export const header = style({
  padding: `${vars.space[2]} ${vars.space[3]}`,
  background: vars.color.ground,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.inkSoft,
  textAlign: 'left',
});

/** A row, under a rule. */
export const row = style({
  borderTop: `${BORDER_WIDTH} solid ${vars.color.border}`,
});

/** Base of a cell. */
const cellBase = style({
  padding: vars.space[3],
  verticalAlign: 'top',
});

/** Base of a cell in the monospace font. */
const codeCellBase = style([cellBase, { fontFamily: CODE_FONT_FAMILY }]);

/** The cells: name in semibold, type in the strong accent, default value muted, description. */
export const cell = styleVariants({
  name: [codeCellBase, { fontWeight: FONT_WEIGHT.semibold }],
  type: [codeCellBase, { color: vars.color.onAccentTint, overflowWrap: 'anywhere' }],
  defaultValue: [codeCellBase, { color: vars.color.inkMuted }],
  description: [cellBase, { color: vars.color.inkSoft }],
});
