import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Panel under the toolbar, on the surface, as in the Main mockup. */
export const panel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  padding: `${vars.space[3]} ${vars.space[4]}`,
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.border}`,
  background: vars.color.surface,
});

/** "Emojis fréquents · cliquez pour insérer". */
export const caption = style({
  ...vars.text.caption,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.inkMuted,
});

/** Grid of the emojis, which wraps. */
export const emojis = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[1],
});

/**
 * Button of one emoji, a 44 px touch target on the ground color. Its 20 px glyph takes the
 * closest text size, the 22 px of the wordmark.
 */
export const emoji = style({
  width: vars.size.controlLg,
  height: vars.size.controlLg,
  padding: 0,
  border: 0,
  borderRadius: vars.radius.sm,
  background: vars.color.ground,
  fontSize: vars.text.wordmark.fontSize,
  cursor: 'pointer',
});
