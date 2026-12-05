import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Narrowest option of a network, so that two fit side by side in the dialog. */
const OPTION_MIN_WIDTH = '220px';

/** The sentence above the options, 16 px apart. */
export const step = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/** « Choisissez le réseau… », 14 px in the soft ink. */
export const intro = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
});

/**
 * Options in two columns, 10 px apart, which takes 12 px; one column on a phone. A list without
 * bullets.
 */
export const options = style({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fill, minmax(min(${OPTION_MIN_WIDTH}, 100%), 1fr))`,
  gap: vars.space[3],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});
