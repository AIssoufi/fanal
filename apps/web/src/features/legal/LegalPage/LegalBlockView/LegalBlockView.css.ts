import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { NARROW_PHONE_MEDIA } from '../../../../styles/media';
import { LEGAL_ROW_COLUMNS } from '../constants';

/** A paragraph, 15 px in the soft ink. */
export const paragraph = style({
  ...vars.text.bodyLg,
  margin: 0,
  color: vars.color.inkSoft,
});

/** Table of terms, closed by a thin line under its last row. */
export const table = style({
  margin: 0,
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
});

/**
 * A row: the term, then what it says, 12 px apart and 12 px high inside, under a thin line.
 * Under 480 px, the two stack, 4 px apart.
 */
export const row = style({
  display: 'grid',
  gridTemplateColumns: LEGAL_ROW_COLUMNS,
  gap: vars.space[3],
  paddingBlock: vars.space[3],
  borderTop: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
  '@media': {
    [NARROW_PHONE_MEDIA]: { gridTemplateColumns: 'minmax(0, 1fr)', gap: vars.space[1] },
  },
});

/** The term, 14 px in semibold. */
export const term = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.ink,
});

/** What the term says, 14 px in the soft ink. */
export const definition = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
});

/** Bulleted list, 20 px in from the left. */
export const bullets = style({
  ...vars.text.bodyLg,
  margin: 0,
  paddingLeft: vars.space[5],
  color: vars.color.inkSoft,
});

/** An item, 6 px above the next one (`space[2]`). */
export const bullet = style({
  selectors: {
    '&:not(:last-child)': { marginBottom: vars.space[2] },
  },
});
