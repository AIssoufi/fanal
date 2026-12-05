import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** The days, one under the other, 20 px apart as the parts of the page. */
export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
});

/** A day: its title above its posts, 12 px apart, as the day of the phone calendar. */
export const day = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** « Aujourd’hui, jeudi 3 décembre », 15 px in semibold, as on the phone calendar. */
export const title = style({
  ...vars.text.bodyLg,
  fontWeight: FONT_WEIGHT.semibold,
  margin: 0,
  color: vars.color.inkSoft,
});
