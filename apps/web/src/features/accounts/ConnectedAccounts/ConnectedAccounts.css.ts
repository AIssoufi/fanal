import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Narrowest card of an account, from the grid of the mockup. */
const CARD_MIN_WIDTH = '280px';

/** Section: its title above the grid, 14 px apart, which takes the closest space, 12 px. */
export const section = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** « Comptes connectés » on the left, the count on the right; they wrap when narrow. */
export const head = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  gap: vars.space[3],
});

/** « Comptes connectés », in the `title` style of the cards. */
export const title = style({
  ...vars.text.title,
  margin: 0,
});

/** « 5 comptes, tous à jour », 13 px muted. */
export const summary = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  color: vars.color.inkMuted,
});

/** Grid of the cards, 280 px wide at least, 16 px apart, without bullets. */
export const grid = style({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fill, minmax(${CARD_MIN_WIDTH}, 1fr))`,
  gap: vars.space[4],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});
