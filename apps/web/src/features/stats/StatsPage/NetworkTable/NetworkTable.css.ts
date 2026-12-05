import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { TABLE_MIN_WIDTH } from './constants';

/** Frame that scrolls the table sideways on a narrow screen. */
export const scroller = style({
  overflowX: 'auto',
});

/** Table of the networks. */
export const table = style({
  ...vars.text.body,
  width: '100%',
  minWidth: TABLE_MIN_WIDTH,
  borderCollapse: 'collapse',
});

/** Head of a column, the figures on the right. */
export const columnHeader = style({
  ...vars.text.caption,
  padding: vars.space[3],
  fontWeight: FONT_WEIGHT.semibold,
  textAlign: 'right',
  color: vars.color.inkMuted,
  selectors: {
    '&:first-child': { paddingLeft: 0, textAlign: 'left' },
    '&:last-child': { paddingRight: 0 },
  },
});

/** Row of a network, under a thin line. */
export const row = style({
  borderTop: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
});

/** Name of the network, at the start of its row. */
export const rowHeader = style({
  padding: `${vars.space[3]} ${vars.space[3]} ${vars.space[3]} 0`,
  textAlign: 'left',
  fontWeight: FONT_WEIGHT.semibold,
});

/** Badge and name of the network, 10 px apart (`space[3]`). */
export const network = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Figure of a network, the rate in bold. */
export const cell = style({
  padding: vars.space[3],
  textAlign: 'right',
  whiteSpace: 'nowrap',
  selectors: {
    '&:last-child': { paddingRight: 0, fontWeight: FONT_WEIGHT.semibold },
  },
});

/** Text of a period without network. */
export const empty = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkMuted,
});
