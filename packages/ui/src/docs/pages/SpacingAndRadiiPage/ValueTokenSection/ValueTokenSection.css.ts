import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { BORDER_WIDTH, FONT_WEIGHT } from '../../../../styles/constants';
import { CODE_FONT_FAMILY } from '../../../constants';
import { TOKEN_COLUMN_WIDTH_PX, USAGE_COLUMN_WIDTH_PX } from './constants';

/** The section: its title, then its table. */
export const section = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** Title of the section. */
export const title = style({
  ...vars.text.displayMd,
  margin: 0,
});

/** Table of the tokens. */
export const table = style({
  width: '100%',
  borderCollapse: 'collapse',
  textAlign: 'left',
});

/** Header of a column. */
export const columnHeader = style({
  ...vars.text.caption,
  fontWeight: FONT_WEIGHT.semibold,
  padding: `0 ${vars.space[3]} ${vars.space[2]} 0`,
  color: vars.color.inkMuted,
});

/** A row of the table, under a line. */
export const row = style({
  borderTop: `${BORDER_WIDTH} solid ${vars.color.border}`,
});

/** Cell of the name of the token, its name in the code and its value. */
export const tokenCell = style({
  width: TOKEN_COLUMN_WIDTH_PX,
  padding: `${vars.space[4]} ${vars.space[3]} ${vars.space[4]} 0`,
  verticalAlign: 'middle',
});

/** Name of the token. */
export const tokenName = style({
  ...vars.text.body,
  display: 'block',
  fontWeight: FONT_WEIGHT.semibold,
});

/** Name of the token in the code and its value. */
export const tokenPath = style({
  ...vars.text.caption,
  fontFamily: CODE_FONT_FAMILY,
  color: vars.color.inkMuted,
});

/** Cell of the example. */
export const sampleCell = style({
  padding: `${vars.space[4]} ${vars.space[3]}`,
  verticalAlign: 'middle',
});

/** A bar as long as the margin. */
export const bar = style({
  display: 'block',
  height: vars.space[2],
  borderRadius: vars.radius.xs,
  background: vars.color.accent,
});

/** A square with the corner of the radius. */
export const corner = style({
  display: 'block',
  width: vars.size.controlXl,
  height: vars.size.controlXl,
  border: `${BORDER_WIDTH} solid ${vars.color.accent}`,
  background: vars.color.accentTint,
});

/** Cell of the usage. */
export const usageCell = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  width: USAGE_COLUMN_WIDTH_PX,
  padding: `${vars.space[4]} 0 ${vars.space[4]} ${vars.space[3]}`,
  verticalAlign: 'middle',
  color: vars.color.inkMuted,
});
