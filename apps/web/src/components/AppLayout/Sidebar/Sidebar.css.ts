import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/**
 * Dark column of the desktop navigation, from the Sidebar mockup. Its 14 px side padding takes
 * `space[3]`, and its 28 px gap `space[6]`.
 */
export const sidebar = style({
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[6],
  height: '100%',
  overflowY: 'auto',
  padding: `${vars.space[6]} ${vars.space[3]}`,
  background: vars.color.nav,
  color: vars.color.onNav,
});

/** Logo and product name, at the top. */
export const brand = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  paddingInline: vars.space[2],
});

/** Product name, in the `wordmark` style. */
export const wordmark = style({
  ...vars.text.wordmark,
});

/** Link to the composer, as wide as the column; its look comes from the signal button. */
export const compose = style({
  boxSizing: 'border-box',
  width: '100%',
  textDecoration: 'none',
});

/** Plus icon of the link to the composer. */
export const composeIcon = style({
  width: vars.space[4],
  height: vars.space[4],
});

/** List of the entries. */
export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});
