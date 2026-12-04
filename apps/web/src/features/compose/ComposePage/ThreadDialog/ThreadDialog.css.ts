import { vars } from '@fanal/tokens';
import { BORDER_WIDTH_STRONG, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Messages of the thread, linked by their line. */
export const messages = style({
  display: 'flex',
  flexDirection: 'column',
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** "Ajouter une réponse", dashed, under the fields of the messages. */
export const add = style({
  marginInlineStart: `calc(${vars.size.badgeMd} + ${vars.space[4]})`,
  borderStyle: 'dashed',
  borderWidth: BORDER_WIDTH_STRONG,
  borderColor: vars.color.borderStrong,
});

/** "3 messages dans le fil", on the left of the buttons. */
export const summary = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  marginInlineEnd: 'auto',
  color: vars.color.inkMuted,
});
