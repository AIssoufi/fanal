import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { DISABLED_OPACITY, FONT_WEIGHT } from '../../styles/constants';

/** Rail that holds the options side by side: the `fn-segment` class of the reference CSS. */
export const rail = style({
  display: 'inline-flex',
  flexWrap: 'wrap',
  gap: vars.space[1],
  padding: vars.space[1],
  borderRadius: vars.radius.lg,
  background: vars.color.surfaceSunken,
});

/**
 * One option, `control-md` high since the rail adds its padding around it. The selected one is
 * raised; its 9 px radius takes the nearest token.
 */
export const segment = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  height: vars.size.controlMd,
  minWidth: vars.size.controlLg,
  paddingBlock: 0,
  paddingInline: vars.space[4],
  border: 0,
  borderRadius: vars.radius.sm,
  background: 'transparent',
  color: vars.color.inkSoft,
  cursor: 'pointer',
  selectors: {
    '&[aria-pressed="true"]': {
      background: vars.color.surface,
      color: vars.color.ink,
      boxShadow: vars.shadow.raised,
    },
    '&:disabled': { opacity: DISABLED_OPACITY, cursor: 'not-allowed' },
  },
});
