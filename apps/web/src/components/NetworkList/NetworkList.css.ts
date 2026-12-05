import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** The networks side by side, 6 px apart as in the mockups, which takes `space[2]`. */
export const list = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A network, its badge and its name on the ground color; the 30 px of the mockups take `badgeMd`. */
export const network = style({
  ...vars.text.label,
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[2],
  minHeight: vars.size.badgeMd,
  paddingInline: `${vars.space[1]} ${vars.space[3]}`,
  borderRadius: vars.radius.full,
  background: vars.color.ground,
});
