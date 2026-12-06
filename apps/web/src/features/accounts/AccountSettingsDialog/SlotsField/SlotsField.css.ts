import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT, PHONE_MEDIA } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Column of the label, the hint, the chips and the time to add, 8 px apart as in the mockup. */
export const field = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});

/** « Créneaux habituels », in the `label` style, as the label of a field. */
export const label = style({
  ...vars.text.label,
  color: vars.color.inkSoft,
});

/** « Proposés en premier… », in the `caption` style, as the hint of a field. */
export const hint = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});

/** « 12 créneaux au plus. », in place of the new slot, in the style of the hint. */
export const limit = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.inkMuted,
});

/** Row of the chips, which wraps. */
export const chips = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/**
 * Chip of a slot, from the mockup: `accent-tint` and `on-accent-tint`, 36 px high, its 14 px of
 * room before the time taken as 12 px.
 */
export const chip = style({
  ...vars.text.body,
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[1],
  height: vars.size.controlSm,
  paddingInlineStart: vars.space[3],
  paddingInlineEnd: vars.space[1],
  borderRadius: vars.radius.full,
  background: vars.color.accentTint,
  color: vars.color.onAccentTint,
  fontWeight: FONT_WEIGHT.semibold,
});

/**
 * Round button that removes a slot, 28 px in the mockup, taken as the 32 px of a badge; its
 * target reaches 44 px around it.
 */
export const remove = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: vars.size.badgeMd,
  height: vars.size.badgeMd,
  padding: 0,
  border: 0,
  borderRadius: vars.radius.full,
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
  selectors: {
    '&::before': {
      content: '""',
      position: 'absolute',
      inset: `calc((${vars.size.badgeMd} - ${vars.size.controlLg}) / 2)`,
    },
    '&:disabled': { cursor: 'not-allowed' },
  },
});

/** Cross of the button, 14 px in the mockup, taken as 16 px. */
export const removeIcon = style({
  width: vars.space[4],
  height: vars.space[4],
});

/** Row of the time of a new slot and « Ajouter un créneau », which wraps. */
export const add = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[2],
});

/**
 * Time of a new slot, drawn as the controls of the fields: on a phone, `control-xl` high, its
 * text in `field-touch`.
 */
export const time = style({
  ...vars.text.body,
  height: vars.size.controlLg,
  paddingInline: vars.space[3],
  border: `${BORDER_WIDTH} solid ${vars.color.borderStrong}`,
  borderRadius: vars.radius.md,
  background: vars.color.surface,
  color: vars.color.ink,
  selectors: {
    '&:disabled': { color: vars.color.inkMuted, background: vars.color.surfaceMuted },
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
