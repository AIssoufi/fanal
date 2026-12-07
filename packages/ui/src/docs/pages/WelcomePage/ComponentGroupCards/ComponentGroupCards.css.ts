import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { FONT_WEIGHT } from '../../../../styles/constants';
import { COMPONENT_GROUP_COLUMNS } from './constants';

/** The groups, three by row. */
export const grid = style({
  gridTemplateColumns: `repeat(${String(COMPONENT_GROUP_COLUMNS)}, minmax(0, 1fr))`,
});

/** Inside of a card: the name and the count, then the components. */
export const card = style({ gap: vars.space[2] });

/** Number of components of the group. */
export const count = style({
  ...vars.text.caption,
  display: 'inline-flex',
  alignItems: 'center',
  flexShrink: 0,
  height: vars.size.badgeSm,
  padding: `0 ${vars.space[3]}`,
  borderRadius: vars.radius.full,
  fontWeight: FONT_WEIGHT.semibold,
  background: vars.color.surfaceSunken,
  color: vars.color.inkSoft,
});
