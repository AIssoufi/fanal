import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** The lock beside the sentence; the 10 px between them take `space[3]`. */
export const row = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.space[3],
  color: vars.color.inkSoft,
});

/** The lock, 18 px. */
export const icon = style({
  flex: 'none',
  width: vars.size.badgeXs,
  height: vars.size.badgeXs,
});

/** Why there is no password to change. */
export const text = style({
  ...vars.text.body,
  margin: 0,
});
