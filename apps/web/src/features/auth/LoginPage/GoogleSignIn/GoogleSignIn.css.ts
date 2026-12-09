import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** The button, then the reason of a failure under it. */
export const google = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** « Continuer avec Google », as wide as the column. */
export const button = style({
  width: '100%',
});

/** Margin of the « G » of Google, which adds to the gap of the button: the 12 px of the mockups. */
export const mark = style({
  marginRight: vars.space[1],
});

/** « ou avec votre e-mail », between two lines. */
export const separator = style({
  ...vars.text.caption,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  color: vars.color.inkMuted,
});

/** A line of the separator, as long as the room left. */
export const line = style({
  flex: 1,
  height: BORDER_WIDTH,
  background: vars.color.border,
});
