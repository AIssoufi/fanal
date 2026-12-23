import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Heading, then its list. */
export const block = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});

/** Heading of the list, in semibold. */
export const title = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  margin: 0,
  color: vars.color.ink,
});

/** Lines with their bullets. */
export const list = style({
  ...vars.text.body,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  margin: 0,
  paddingInlineStart: vars.space[5],
  color: vars.color.inkSoft,
  listStyle: 'disc',
});
