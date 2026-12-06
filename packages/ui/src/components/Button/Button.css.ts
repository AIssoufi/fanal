import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import {
  BORDER_WIDTH,
  BORDER_WIDTH_STRONG,
  DISABLED_OPACITY,
  FONT_WEIGHT,
} from '../../styles/constants';
import { PHONE_MEDIA } from '../../styles/media';
import type { ButtonVariant } from './types';

/** A button whose action runs: `aria-busy` from the `isLoading` prop. */
const LOADING_SELECTOR = '[aria-busy="true"]';

/**
 * Class of a text button, by `variant`; give it to a link that must look like a button.
 *
 * The base holds the secondary look, so an unknown variant still renders a plain button. A
 * loading button of any variant takes the grey of the DemoAccess mockup, without a border. On a
 * phone, it grows from `control-lg` to `control-xl` ("Règles de conception" of the design system).
 */
export const buttonRecipe = recipe({
  base: {
    ...vars.text.body,
    fontWeight: FONT_WEIGHT.semibold,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: vars.space[2],
    height: vars.size.controlLg,
    paddingBlock: 0,
    paddingInline: vars.space[4],
    border: `${BORDER_WIDTH} solid ${vars.color.borderStrong}`,
    borderRadius: vars.radius.md,
    background: vars.color.surface,
    color: vars.color.ink,
    cursor: 'pointer',
    textDecoration: 'none',
    '@media': {
      [PHONE_MEDIA]: { height: vars.size.controlXl },
    },
    selectors: {
      '&:disabled': { opacity: DISABLED_OPACITY, cursor: 'not-allowed' },
      [`&${LOADING_SELECTOR}`]: {
        borderColor: 'transparent',
        background: vars.color.surfaceSunken,
        color: vars.color.inkMuted,
        cursor: 'not-allowed',
      },
    },
  },
  variants: {
    variant: {
      secondary: {},
      primary: {
        paddingInline: vars.space[6],
        borderColor: vars.color.accent,
        background: vars.color.accent,
        color: vars.color.onAccent,
        selectors: {
          [`&:hover:not(:disabled, ${LOADING_SELECTOR})`]: {
            borderColor: vars.color.accentStrong,
            background: vars.color.accentStrong,
          },
        },
      },
      signal: {
        fontWeight: FONT_WEIGHT.bold,
        borderColor: vars.color.signal,
        background: vars.color.signal,
        color: vars.color.onSignal,
      },
      dashed: {
        borderStyle: 'dashed',
        borderWidth: BORDER_WIDTH_STRONG,
      },
      ghost: {
        borderColor: 'transparent',
        background: 'transparent',
        color: vars.color.inkMuted,
      },
    } satisfies Record<ButtonVariant, object>,
  },
  defaultVariants: { variant: 'secondary' },
});

/** Leading icon of a button, 16 px: the 18 px of the reference CSS on the space scale. */
export const icon = style({
  flex: 'none',
  width: vars.space[4],
  height: vars.space[4],
});
