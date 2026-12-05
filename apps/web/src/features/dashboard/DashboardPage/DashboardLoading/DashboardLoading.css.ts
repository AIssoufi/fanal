import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { keyframes, style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { FIGURE_MIN_WIDTH } from '../../../../components/FigureCards/constants';
import { REDUCED_MOTION_MEDIA, TABLET_MEDIA } from '../../../../styles/media';
import { DAY_WIDTH } from '../constants';
import { ASIDE_BLOCK_HEIGHT, PILL_WIDTH, PULSE_DURATION, PULSE_LOW_OPACITY } from './constants';

/** A beat of the skeletons, which fade a little and come back. */
const pulse = keyframes({
  '0%, 100%': { opacity: 1 },
  '50%': { opacity: PULSE_LOW_OPACITY },
});

/** The four figures, laid out as the key figures. */
export const figures = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: vars.space[3],
  '@media': {
    [TABLET_MEDIA]: {
      gridTemplateColumns: `repeat(auto-fit, minmax(${FIGURE_MIN_WIDTH}, 1fr))`,
      gap: vars.space[4],
    },
  },
});

/** Card of a figure, its bars 12 px apart; from a tablet, 20 px by 22 px of room (`space[6]`). */
export const figure = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  padding: vars.space[4],
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.xl,
  background: vars.color.surface,
  '@media': {
    [TABLET_MEDIA]: { padding: `${vars.space[5]} ${vars.space[6]}` },
  },
});

/** A post: the box of its day, its two lines, then its state; 14 px apart (`space[4]`). */
export const row = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[4],
});

/** The two lines of a post, 8 px apart. */
export const rowText = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[2],
  minWidth: 0,
});

/**
 * A gray bar in the place of a text or a block, which beats unless the user asks for less
 * motion. Its color, `#E6E8E4` in the mockup, takes the border token; its radius of 6 px,
 * `radius.xs`. Lines of 10 and 12 px take `space[3]`.
 */
export const bone = recipe({
  base: {
    display: 'block',
    flex: 'none',
    borderRadius: vars.radius.xs,
    background: vars.color.border,
    animation: `${pulse} ${PULSE_DURATION} ease-in-out infinite`,
    '@media': {
      [REDUCED_MOTION_MEDIA]: { animation: 'none' },
    },
  },
  variants: {
    size: {
      line: { height: vars.space[3] },
      figure: { height: vars.text.displayLg.fontSize },
      title: { height: vars.space[4] },
      day: { width: DAY_WIDTH, height: DAY_WIDTH, borderRadius: vars.radius.md },
      pill: { width: PILL_WIDTH, height: vars.space[6], borderRadius: vars.radius.full },
      block: { width: '100%', height: ASIDE_BLOCK_HEIGHT, borderRadius: vars.radius.lg },
    },
  },
  defaultVariants: { size: 'line' },
});
