import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { DOT_SIZE, DOT_OFFSET } from './constants';

/** Events of the post, stacked 10 px apart, which takes `space[3]`. */
export const list = style({
  ...vars.text.label,
  fontWeight: vars.text.body.fontWeight,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  margin: 0,
  padding: 0,
  listStyle: 'none',
  color: vars.color.inkSoft,
});

/** An event, its dot then its sentence. */
export const item = style({
  display: 'flex',
  gap: vars.space[3],
});

/** Dot of an event, on the line of its first words. */
export const dot = style({
  flex: 'none',
  width: DOT_SIZE,
  height: DOT_SIZE,
  marginTop: DOT_OFFSET,
  borderRadius: vars.radius.full,
  background: vars.color.borderStrong,
});

/** Date of an event, kept on one line, so that « 17 h 42 » never breaks. */
export const when = style({
  whiteSpace: 'nowrap',
});

/** Who did it, in the ink color. */
export const who = style({
  color: vars.color.ink,
});
