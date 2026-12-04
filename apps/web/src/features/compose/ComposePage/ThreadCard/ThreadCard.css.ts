import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Head of the card: the title and its line on the left, the button on the right. */
export const head = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Title and line under it. */
export const headText = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
});

/** "Fil de publications". */
export const title = style({
  ...vars.text.title,
  margin: 0,
});

/** "3 messages enchaînés, publiés en fil sur X". */
export const summary = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  color: vars.color.inkMuted,
});

/** Messages of the thread, linked by their line. */
export const messages = style({
  display: 'flex',
  flexDirection: 'column',
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** One message: its number, then its label and its text. */
export const message = style({
  display: 'flex',
  gap: vars.space[4],
});

/** Label and text of a message, with room under it for the line. */
export const messageText = style({
  flex: 1,
  minWidth: 0,
  paddingBottom: vars.space[4],
});

/** "Message principal · 112 / 280". */
export const caption = style({
  ...vars.text.caption,
  margin: `0 0 ${vars.space[1]}`,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.inkMuted,
});

/** Text of a message, line breaks kept. */
export const text = style({
  ...vars.text.body,
  margin: 0,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
});
