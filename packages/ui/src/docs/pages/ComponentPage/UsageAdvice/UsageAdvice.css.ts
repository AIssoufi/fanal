import { vars } from '@fanal/tokens';
import { style, styleVariants } from '@vanilla-extract/css';

import { FONT_WEIGHT } from '../../../../styles/constants';

/** The two boxes, side by side, of the same width. */
export const boxes = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[4],
});

/** Base of a box: its title, then its lines. */
const boxBase = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[3],
  padding: vars.space[5],
  borderRadius: vars.radius.xl,
});

/** « À faire » on the accent tint, « À éviter » on the danger tint. */
export const box = styleVariants({
  do: [boxBase, { background: vars.color.accentTint }],
  dont: [boxBase, { background: vars.color.dangerTint }],
});

/** Base of the title of a box. */
const titleBase = style({
  ...vars.text.bodyLg,
  fontWeight: FONT_WEIGHT.semibold,
});

/** Title of a box, in the strong color of its tint. */
export const title = styleVariants({
  do: [titleBase, { color: vars.color.onAccentTint }],
  dont: [titleBase, { color: vars.color.danger }],
});

/** The lines of a box. */
export const lines = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A line: its mark, then its text. */
export const line = style({
  ...vars.text.body,
  display: 'flex',
  gap: vars.space[2],
  color: vars.color.inkSoft,
});

/** Base of the mark of a line, 16 px, at the top of its text. */
const markBase = style({
  flexShrink: 0,
  width: vars.space[4],
  height: vars.space[4],
});

/** The check of « À faire », the cross of « À éviter ». */
export const mark = styleVariants({
  do: [markBase, { color: vars.color.onAccentTint }],
  dont: [markBase, { color: vars.color.danger }],
});
