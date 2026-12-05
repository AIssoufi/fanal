import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import type { CalloutTone } from './types';

/**
 * Box of a callout, by `tone`, from the error states of the DemoAccess mockup: 14 by 16 px of
 * room (`space[4]`), the icon 12 px before the message, 12 px corners.
 */
export const calloutRecipe = recipe({
  base: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: vars.space[3],
    padding: vars.space[4],
    borderRadius: vars.radius.lg,
  },
  variants: {
    tone: {
      danger: { background: vars.color.dangerTint, color: vars.color.danger },
      neutral: { background: vars.color.ground, color: vars.color.inkSoft },
    } satisfies Record<CalloutTone, object>,
  },
});

/** Icon before the message, 20 px, in the color of the message. */
export const icon = style({
  flex: 'none',
  width: vars.space[5],
  height: vars.space[5],
});

/** Message of the callout, in the body text. */
export const message = style({
  ...vars.text.body,
  flex: 1,
  margin: 0,
});
