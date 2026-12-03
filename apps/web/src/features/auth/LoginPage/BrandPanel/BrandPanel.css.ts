import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../../styles/media';
import { BRAND_CONTENT_MAX_WIDTH } from './constants';

/**
 * Dark half of the sign-in page: the brand on top, the illustration, then the promise. It shares
 * the width with the form from tablets, and leaves phones to the form, as MobileLogin does.
 */
export const panel = style({
  boxSizing: 'border-box',
  display: 'none',
  flexDirection: 'column',
  justifyContent: 'space-between',
  gap: vars.space[10],
  padding: vars.space[10],
  overflow: 'hidden',
  background: vars.color.nav,
  color: vars.color.onNav,
  '@media': {
    [TABLET_MEDIA]: { display: 'flex' },
  },
});

/** Lantern and word Fanal; the 34 px lantern of the mockup keeps the default 32 px. */
export const brand = style({
  ...vars.text.wordmark,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Promise and the text under it. */
export const pitch = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  maxWidth: BRAND_CONTENT_MAX_WIDTH,
});

/** Promise, in the display font. */
export const tagline = style({
  ...vars.text.displayXl,
  margin: 0,
});

/** Text under the promise; the 15 px of the mockup take `body-lg`. */
export const description = style({
  ...vars.text.bodyLg,
  margin: 0,
  color: vars.color.onNavMuted,
});
