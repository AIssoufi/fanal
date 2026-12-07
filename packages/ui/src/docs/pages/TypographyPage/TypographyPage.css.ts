import { vars } from '@fanal/tokens';
import { globalStyle, style } from '@vanilla-extract/css';

import { BORDER_WIDTH, FONT_WEIGHT } from '../../../styles/constants';
import { CODE_FONT_FAMILY } from '../../constants';
import { STYLE_COLUMN_WIDTH_PX, USAGE_COLUMN_WIDTH_PX } from './constants';

/** The two family cards, side by side. */
export const families = style({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: vars.space[4],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** The section of the scale: its title, then its table. */
export const scale = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** Title of the scale. */
export const scaleTitle = style({
  ...vars.text.displayMd,
  margin: 0,
});

/** Table of the styles. */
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

globalStyle(`${row} > *`, { verticalAlign: 'middle' });

/** Cell of the name of the style and its values. */
export const styleCell = style({
  width: STYLE_COLUMN_WIDTH_PX,
  padding: `${vars.space[4]} ${vars.space[3]} ${vars.space[4]} 0`,
});

/** Name of the style. */
export const styleName = style({
  ...vars.text.body,
  display: 'block',
  fontWeight: FONT_WEIGHT.semibold,
});

/** Size, line height and weight of the style. */
export const styleMeta = style({
  ...vars.text.caption,
  fontFamily: CODE_FONT_FAMILY,
  color: vars.color.inkMuted,
});

/** Cell of the example. */
export const sampleCell = style({
  padding: `${vars.space[4]} ${vars.space[3]}`,
});

/** Cell of the usage. */
export const usageCell = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  width: USAGE_COLUMN_WIDTH_PX,
  padding: `${vars.space[4]} 0 ${vars.space[4]} ${vars.space[3]}`,
  color: vars.color.inkMuted,
});
