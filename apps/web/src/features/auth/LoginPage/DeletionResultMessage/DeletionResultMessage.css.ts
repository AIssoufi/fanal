import { vars } from '@fanal/tokens';
import { FOCUS_RING_OFFSET, FOCUS_RING_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

/**
 * Box of the message, as wide as the form: soft green for a deleted account, neutral for a
 * deletion to check. The ring shows whenever the message holds the focus, after a click too, as
 * the mockup draws it.
 */
export const message = recipe({
  base: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: vars.space[3],
    padding: vars.space[4],
    borderRadius: vars.radius.lg,
    selectors: {
      '&:focus': {
        outline: `${FOCUS_RING_WIDTH} solid ${vars.color.accent}`,
        outlineOffset: FOCUS_RING_OFFSET,
      },
    },
  },
  variants: {
    result: {
      deleted: { background: vars.color.accentTint, color: vars.color.onAccentTint },
      unconfirmed: { background: vars.color.ground, color: vars.color.inkSoft },
    },
  },
});

/** Icon before the message, 20 px, in the color of the message. */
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

/** What it changes for the user, or what to do next. */
export const text = style({
  ...vars.text.body,
  margin: 0,
});
