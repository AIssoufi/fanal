import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** The fields, then the box of the disconnection, 20 px apart as in the mockup. */
export const content = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
});

/** Column of the fields, 20 px apart as in the mockup. */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
});

/** « Modifications enregistrées », on the left of the buttons, in `on-accent-tint`. */
export const saved = style({
  ...vars.text.label,
  marginInlineEnd: 'auto',
  color: vars.color.onAccentTint,
});
