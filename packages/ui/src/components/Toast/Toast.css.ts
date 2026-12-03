import { vars } from '@fanal/tokens';
import { createVar, style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { BORDER_WIDTH, FONT_WEIGHT } from '../../styles/constants';
import type { ToastTone } from './types';

/** Color of the dot before the message, set by the tone. */
const dotColor = createVar();

/** Color of the action, set by the tone. */
const actionColor = createVar();

/**
 * Frame of a toast, by `tone`, from the notifications of the SystemFeedback mockup. Its shadow
 * takes `shadow-raised`, since the design system has only two shadows, and the border of an
 * error takes `danger-strong`.
 */
export const toastRecipe = recipe({
  base: {
    vars: { [dotColor]: vars.color.accent, [actionColor]: vars.color.accent },
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[3],
    padding: `${vars.space[3]} ${vars.space[3]} ${vars.space[3]} ${vars.space[4]}`,
    border: `${BORDER_WIDTH} solid ${vars.color.border}`,
    borderRadius: vars.radius.lg,
    background: vars.color.surface,
    color: vars.color.ink,
    boxShadow: vars.shadow.raised,
  },
  variants: {
    tone: {
      default: {},
      error: {
        vars: { [dotColor]: vars.color.dangerStrong, [actionColor]: vars.color.danger },
        borderColor: vars.color.dangerStrong,
        color: vars.color.danger,
      },
    } satisfies Record<ToastTone, object>,
  },
});

/** Dot in the tone color, before the message. */
export const dot = style({
  flex: 'none',
  width: vars.space[2],
  height: vars.space[2],
  borderRadius: vars.radius.full,
  background: dotColor,
});

/** Message of the toast. */
export const message = style({
  ...vars.text.body,
  flex: 1,
});

/**
 * Action of the toast, such as "Annuler", in the tone color. It is `control-lg` high, the
 * minimum touch target, where the mockup draws 36 px.
 */
export const action = style({
  ...vars.text.label,
  flex: 'none',
  height: vars.size.controlLg,
  paddingBlock: 0,
  paddingInline: vars.space[3],
  border: 0,
  borderRadius: vars.radius.sm,
  background: 'transparent',
  color: actionColor,
  fontWeight: FONT_WEIGHT.semibold,
  cursor: 'pointer',
});
