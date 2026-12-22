import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { BORDER_WIDTH, DISABLED_OPACITY } from '../../styles/constants';
import type { IconButtonVariant } from './types';

/**
 * Class of an icon button, by `variant`.
 *
 * The base holds the plain look, so an unknown variant still renders a plain icon button.
 */
export const iconButtonRecipe = recipe({
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    // Beside a long title, the target keeps its 44 px.
    flexShrink: 0,
    width: vars.size.controlLg,
    height: vars.size.controlLg,
    padding: 0,
    border: 0,
    borderRadius: vars.radius.sm,
    background: 'transparent',
    color: vars.color.inkSoft,
    cursor: 'pointer',
    selectors: {
      '&:hover:not(:disabled):not([aria-disabled="true"])': {
        background: vars.color.surfaceSunken,
      },
      '&:disabled, &[aria-disabled="true"]': { opacity: DISABLED_OPACITY, cursor: 'not-allowed' },
    },
  },
  variants: {
    variant: {
      plain: {},
      outlined: {
        border: `${BORDER_WIDTH} solid ${vars.color.borderStrong}`,
        borderRadius: vars.radius.md,
        background: vars.color.surface,
        color: vars.color.ink,
      },
    } satisfies Record<IconButtonVariant, object>,
  },
  defaultVariants: { variant: 'plain' },
});

/** Icon of an icon button, 20 px: the 19 px of the reference CSS on the space scale. */
export const icon = style({
  flex: 'none',
  width: vars.space[5],
  height: vars.space[5],
});
