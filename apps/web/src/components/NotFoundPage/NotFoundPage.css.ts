import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { CONTENT_MAX_WIDTH, ERROR_CODE_FONT_SIZE } from './constants';

/** Column of the page: the code, the title, the explanation and the ways out. */
export const content = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: vars.space[5],
  width: '100%',
  maxWidth: CONTENT_MAX_WIDTH,
});

/** "404" next to the signal illustration. */
export const illustration = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[4],
});

/** The "404", drawn large in the display font and the accent color. */
export const errorCode = style({
  fontFamily: vars.font.display,
  fontSize: ERROR_CODE_FONT_SIZE,
  lineHeight: 1,
  fontWeight: vars.text.wordmark.fontWeight,
  color: vars.color.accent,
});

/** Title of the page. */
export const title = style({
  ...vars.text.displayXl,
  margin: 0,
});

/** Explanation under the title; the 16 px of the mockup take `body-lg`. */
export const description = style({
  ...vars.text.bodyLg,
  margin: 0,
  color: vars.color.inkSoft,
});

/** Links out of the page, side by side, wrapping on a narrow screen. */
export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[3],
});
