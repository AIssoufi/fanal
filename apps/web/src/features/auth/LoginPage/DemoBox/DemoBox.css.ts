import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Grey box of the demo, from the Login mockup: 16 px of room, its parts 12 px apart. */
export const box = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  padding: vars.space[4],
  borderRadius: vars.radius.lg,
  background: vars.color.ground,
});

/** Title and sentence of the box, 4 px apart. */
export const heading = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
});

/** Title of the box, 14 px semibold. */
export const title = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  margin: 0,
});

/** Sentence under the title, 13 px regular in the soft ink. */
export const description = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  color: vars.color.inkSoft,
});

/** "Essayer la démo", as wide as the box. */
export const button = style({
  width: '100%',
});
