import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { NETWORK_COLUMN_WIDTHS } from '../constants';

/** Column of a network, as wide as the device of the preview allows. */
export const columnRecipe = recipe({
  base: {
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[3],
    minWidth: 0,
    maxWidth: '100%',
  },
  variants: {
    device: {
      desktop: { flex: `0 1 ${NETWORK_COLUMN_WIDTHS.desktop}` },
      mobile: { flex: `0 1 ${NETWORK_COLUMN_WIDTHS.mobile}` },
    },
  },
});

/** Network on the left, count on the right. */
export const head = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[2],
});

/** Badge and name of the network. */
export const name = style({
  ...vars.text.label,
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[2],
  margin: 0,
});

/** "228 / 3 000", in danger past the limit of the network. */
export const countRecipe = recipe({
  base: {
    ...vars.text.caption,
    fontWeight: FONT_WEIGHT.semibold,
    color: vars.color.inkSoft,
  },
  variants: {
    over: {
      true: { color: vars.color.danger },
      false: {},
    },
  },
});

/** Post on the surface color, over the ground of the preview. */
export const post = style({
  background: vars.color.surface,
});

/** Note on how the network shows the text. */
export const note = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.inkSoft,
});
