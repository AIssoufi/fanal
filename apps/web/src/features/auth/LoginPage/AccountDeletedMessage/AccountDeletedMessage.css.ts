import { vars } from '@fanal/tokens';
import { FOCUS_RING_OFFSET, FOCUS_RING_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/**
 * Soft green box of the message, as wide as the form. The ring shows whenever the message holds
 * the focus, after a click too, as the mockup draws it.
 */
export const message = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.space[3],
  padding: vars.space[4],
  borderRadius: vars.radius.lg,
  background: vars.color.accentTint,
  color: vars.color.onAccentTint,
  selectors: {
    '&:focus': {
      outline: `${FOCUS_RING_WIDTH} solid ${vars.color.accent}`,
      outlineOffset: FOCUS_RING_OFFSET,
    },
  },
});

/** Tick before the message, 20 px, in the color of the message. */
export const icon = style({
  flex: 'none',
  width: vars.space[5],
  height: vars.space[5],
});

/** Title and text, one under the other. */
export const texts = style({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  minWidth: 0,
});

/** What happened, in semibold. */
export const title = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  margin: 0,
});

/** What it changes on the devices of the user. */
export const text = style({
  ...vars.text.body,
  margin: 0,
});
