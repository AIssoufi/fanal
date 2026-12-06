import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { BORDER_WIDTH, BORDER_WIDTH_STRONG, DISABLED_OPACITY } from '../../styles/constants';
import { PHONE_MEDIA } from '../../styles/media';

/** Column that stacks the label, the control and the hint. */
export const field = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});

/** Label of a field, in the `label` style. */
export const label = style({
  ...vars.text.label,
  color: vars.color.inkSoft,
});

/** Hint under a field, in the `caption` style. */
export const hint = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});

/**
 * Error message under a field.
 *
 * The error message of the SystemFeedback mockup: the hint style, in the danger text color.
 */
export const error = style([hint, { color: vars.color.danger }]);

/**
 * Control of a field, with its read-only, invalid and disabled states.
 *
 * Shared by the input of TextField and the textarea of TextArea. On a phone, it grows to
 * `control-xl` and its text to `field-touch`, 16 px, under which Safari zooms the page when the
 * field gets the focus ("Règles de conception" of the design system).
 */
export const control = style({
  ...vars.text.body,
  height: vars.size.controlLg,
  paddingBlock: 0,
  paddingInline: vars.space[3],
  border: `${BORDER_WIDTH} solid ${vars.color.borderStrong}`,
  borderRadius: vars.radius.md,
  background: vars.color.surface,
  color: vars.color.ink,
  selectors: {
    '&[readonly]': {
      borderColor: vars.color.ground,
      background: vars.color.ground,
      color: vars.color.inkSoft,
    },
    // Thicker outline, as in the SystemFeedback mockup.
    '&[aria-invalid="true"]': {
      borderColor: vars.color.dangerStrong,
      borderWidth: BORDER_WIDTH_STRONG,
    },
    '&:disabled': { opacity: DISABLED_OPACITY, cursor: 'not-allowed' },
  },
  '@media': {
    [PHONE_MEDIA]: {
      height: vars.size.controlXl,
      fontSize: vars.text.fieldTouch.fontSize,
      lineHeight: vars.text.fieldTouch.lineHeight,
      letterSpacing: vars.text.fieldTouch.letterSpacing,
    },
  },
});
