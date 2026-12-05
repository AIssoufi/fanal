import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { DAYS_PER_WEEK } from '../../constants/calendar';
import { POSTS_DOT_SIZE_PX, STRIP_DAY_HEIGHT_PX } from './constants';

/** The seven days, 4 px apart (`space[1]`). */
export const strip = style({
  display: 'grid',
  gridTemplateColumns: `repeat(${String(DAYS_PER_WEEK)}, minmax(0, 1fr))`,
  gap: vars.space[1],
});

/**
 * A day, a button that chooses it: its weekday, its number and a dot when it has posts; today on
 * the light accent, the day chosen on the accent.
 */
export const day = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.space[1],
  height: `${String(STRIP_DAY_HEIGHT_PX)}px`,
  padding: 0,
  border: 0,
  borderRadius: vars.radius.lg,
  background: 'none',
  font: 'inherit',
  color: vars.color.ink,
  cursor: 'pointer',
  selectors: {
    '&[aria-current="date"]': { background: vars.color.accentTint },
    '&[aria-pressed="true"]': { background: vars.color.accent, color: vars.color.onAccent },
  },
});

/** « jeu. ». */
export const weekday = style({
  ...vars.text.micro,
});

/** « 3 »; the 17 px of the mockup take the `title` style, in bold. */
export const number = style({
  ...vars.text.title,
  fontWeight: FONT_WEIGHT.bold,
});

/** Dot of a day with posts, on the accent, or on the color of the text of the day chosen. */
export const dot = style({
  width: `${String(POSTS_DOT_SIZE_PX)}px`,
  height: `${String(POSTS_DOT_SIZE_PX)}px`,
  borderRadius: vars.radius.full,
  background: 'transparent',
});

/** Dot of a day that has posts. */
export const dotWithPosts = style({
  background: vars.color.accent,
  selectors: {
    '[aria-pressed="true"] > &': { background: vars.color.onAccent },
  },
});
