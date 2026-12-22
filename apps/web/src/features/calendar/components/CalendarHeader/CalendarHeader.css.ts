import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** The arrows around « Aujourd’hui », side by side, 4 px apart as in the Calendar mockup. */
export const navigation = style({
  display: 'flex',
  gap: vars.space[1],
});

/** An arrow, around which its outline fills. */
export const arrow = style({ position: 'relative' });

/** An arrow under the post held, drawn over its card, which would hide the outline that fills. */
export const heldArrow = style({
  zIndex: 2,
  borderColor: vars.color.accentTint,
  background: vars.color.accentTint,
  color: vars.color.onAccentTint,
});
