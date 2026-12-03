import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** List of the networks of a story. */
export const list = style({
  display: 'grid',
  gap: vars.space[3],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A badge with the network name next to it. */
export const item = style({
  ...vars.text.body,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  color: vars.color.ink,
});
