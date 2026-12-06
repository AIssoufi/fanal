import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/**
 * Box of the banner, on the danger tint, from the ScreenTexts mockup: its 14 by 16 px of room
 * take `space[4]`, as the callouts of the kit do, and 8 px part the title from the quote.
 */
export const notice = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  padding: vars.space[4],
  borderRadius: vars.radius.lg,
  background: vars.color.dangerTint,
  color: vars.color.danger,
});

/** Title of the banner, in semibold, after its icon. */
export const title = style({
  ...vars.text.body,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  margin: 0,
  fontWeight: FONT_WEIGHT.semibold,
});

/** Icon before the title: its 18 px take 20, as the callouts of the kit do. */
export const icon = style({
  flex: 'none',
  width: vars.space[5],
  height: vars.space[5],
});

/** Comment of the admin, on white, with its line breaks. */
export const comment = style({
  ...vars.text.body,
  margin: 0,
  paddingBlock: vars.space[2],
  paddingInline: vars.space[3],
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.sm,
  background: vars.color.surface,
  color: vars.color.ink,
  whiteSpace: 'pre-line',
  overflowWrap: 'anywhere',
});
