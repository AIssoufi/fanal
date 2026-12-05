import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { FONT_WEIGHT } from '../../styles/constants';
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
      info: { background: vars.color.accentTint, color: vars.color.accentStrong },
    } satisfies Record<CalloutTone, object>,
  },
});

/** Icon before the message, 20 px, in the color of the message. */
export const icon = style({
  flex: 'none',
  width: vars.space[5],
  height: vars.space[5],
});

/** Title and message, one under the other: the 2 px of the MobileDemo mockup take `space[1]`. */
export const texts = style({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  minWidth: 0,
});

/** Title of the callout, such as "Démo partagée": the body text, in semibold. */
export const title = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  margin: 0,
});

/** Message of the callout, in the body text. */
export const message = style({
  ...vars.text.body,
  margin: 0,
});
