import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { PHONE_BAR_Z_INDEX } from '../constants';

/**
 * Bar across the bottom of the screen, on the surface, while the page scrolls under it: its 12 px
 * by 16 px of room take `space[3]` and `space[4]`, the 28 px at the bottom `space[6]`.
 */
export const bar = style({
  position: 'sticky',
  bottom: 0,
  zIndex: PHONE_BAR_Z_INDEX,
  padding: `${vars.space[3]} ${vars.space[4]} ${vars.space[6]}`,
  borderTop: `${BORDER_WIDTH} solid ${vars.color.border}`,
  background: vars.color.surface,
});

/** The button, across the bar; the 52 px of the mockup take the height of the kit, 44 px. */
export const button = style({
  width: '100%',
});

/** Sentence under the button, in the style of a hint, 8 px below it. */
export const note = style({
  ...vars.text.caption,
  margin: 0,
  marginTop: vars.space[2],
  color: vars.color.inkMuted,
  textAlign: 'center',
});
