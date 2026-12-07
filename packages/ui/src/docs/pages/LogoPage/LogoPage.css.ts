import { vars } from '@fanal/tokens';
import { style, styleVariants } from '@vanilla-extract/css';

import { BORDER_WIDTH } from '../../../styles/constants';

/** The two backgrounds, side by side. */
export const backgrounds = style({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: vars.space[4],
});

/** A background and its caption. */
export const figure = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  margin: 0,
});

/** The mark and its word, 10 px apart, on the background of its tone. */
export const lockup = styleVariants({
  default: {
    background: vars.color.surface,
    border: `${BORDER_WIDTH} solid ${vars.color.border}`,
    color: vars.color.ink,
  },
  nav: {
    background: vars.color.nav,
    border: `${BORDER_WIDTH} solid ${vars.color.nav}`,
    color: vars.color.onNav,
  },
});

/** Layout shared by both backgrounds. */
export const lockupLayout = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.space[3],
  padding: vars.space[10],
  borderRadius: vars.radius.xl,
});

/** « Fanal » in the style of the word of the logo. */
export const wordmark = style({ ...vars.text.wordmark });

/** Caption under a background. */
export const caption = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});
