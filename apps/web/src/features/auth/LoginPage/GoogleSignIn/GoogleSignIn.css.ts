import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, BORDER_WIDTH_STRONG, FONT_WEIGHT } from '@fanal/ui/styles';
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

/**
 * The « G » of Google in its circle: 22 px in the mockups, `badge-sm` here. Its margin adds to the
 * gap of the button, for the 12 px of the mockups.
 */
export const mark = style({
  ...vars.text.caption,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: vars.size.badgeSm,
  height: vars.size.badgeSm,
  marginRight: vars.space[1],
  borderRadius: vars.radius.full,
  border: `${BORDER_WIDTH_STRONG} solid ${vars.color.inkSoft}`,
  fontWeight: FONT_WEIGHT.bold,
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
