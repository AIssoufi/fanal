import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../styles/media';
import { FIGURE_MIN_WIDTH } from './constants';

/**
 * Two columns of figures, 10 px apart (`space[3]`), on a phone (MobileStats mockup); from a
 * tablet, as many as fit, 16 px apart (Stats and Dashboard mockups).
 */
export const grid = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: vars.space[3],
  margin: 0,
  '@media': {
    [TABLET_MEDIA]: {
      gridTemplateColumns: `repeat(auto-fit, minmax(${FIGURE_MIN_WIDTH}, 1fr))`,
      gap: vars.space[4],
    },
  },
});

/**
 * Card of one figure: 14 px of room on a phone (`space[4]`); from a tablet, 20 px on top and
 * bottom, 22 px on the sides (`space[6]`).
 */
export const figure = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  padding: vars.space[4],
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.xl,
  background: vars.color.surface,
  '@media': {
    [TABLET_MEDIA]: { gap: vars.space[2], padding: `${vars.space[5]} ${vars.space[6]}` },
  },
});

/** What the figure counts: a caption in bold on a phone, a label from a tablet. */
export const label = style({
  ...vars.text.caption,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.inkSoft,
  '@media': {
    [TABLET_MEDIA]: vars.text.label,
  },
});

/** The figure, in `display-md` on a phone and `display-lg` from a tablet. */
export const value = style({
  ...vars.text.displayMd,
  margin: 0,
  '@media': {
    [TABLET_MEDIA]: vars.text.displayLg,
  },
});

/** How to read the figure, only from a tablet, as the mockups show it. */
export const hint = style({
  ...vars.text.caption,
  display: 'none',
  margin: 0,
  color: vars.color.inkMuted,
  '@media': {
    [TABLET_MEDIA]: { display: 'block' },
  },
});
