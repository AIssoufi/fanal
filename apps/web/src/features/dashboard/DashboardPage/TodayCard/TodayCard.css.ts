import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { TIME_WIDTH } from './constants';

/** Posts of the day, 10 px apart in the mockup, which takes `space[3]`. */
export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A post on the light green of the accent; the 14 px of the mockup take `space[4]`. */
export const item = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[4],
  padding: `${vars.space[3]} ${vars.space[4]}`,
  borderRadius: vars.radius.lg,
  background: vars.color.accentTint,
});

/** Time of the post; the 18 px of the mockup take the `title` style, in the display family. */
export const time = style({
  ...vars.text.title,
  fontFamily: vars.text.displayMd.fontFamily,
  flex: 'none',
  width: TIME_WIDTH,
  color: vars.color.onAccentTint,
});

/** Title and line of the post; the 2 px between them take `space[1]`. */
export const texts = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[1],
  minWidth: 0,
});

/** Title of the post. */
export const title = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.ink,
});

/** Networks and state of the post. */
export const meta = style({
  ...vars.text.caption,
  color: vars.color.onAccentTint,
});

/** "Modifier", which keeps its width. */
export const edit = style({
  flex: 'none',
});
