import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/**
 * Page as high as the screen, on the ground color, from the NotFound and ServerError mockups:
 * the brand on top, the content centered below.
 */
export const layout = style({
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  padding: vars.space[8],
  background: vars.color.ground,
  color: vars.color.ink,
});

/** Banner of the page, as wide as the brand, so that the link takes no more than its content. */
export const header = style({
  alignSelf: 'flex-start',
});

/** Lantern and word Fanal, 44 px high so that, as a link, it is a full touch target. */
export const brand = style({
  ...vars.text.wordmark,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  minHeight: vars.size.controlLg,
  color: vars.color.ink,
  textDecoration: 'none',
});

/** Content of the page, centered; the 48 px of the mockups above and below take `space[10]`. */
export const main = style({
  flex: 1,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  paddingBlock: vars.space[10],
});
