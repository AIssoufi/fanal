import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/**
 * Round mark of the trash above the title, from the DeleteDraft mockup: `danger` on
 * `danger-tint`. Its 48 px take the closest size token, 44 px.
 */
export const mark = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: vars.size.controlLg,
  height: vars.size.controlLg,
  borderRadius: vars.radius.full,
  background: vars.color.dangerTint,
  color: vars.color.danger,
});

/** "Supprimer", filled with `danger-strong` as in the mockup, which no button variant offers. */
export const confirm = style({
  borderColor: vars.color.dangerStrong,
  background: vars.color.dangerStrong,
  color: vars.color.onAccent,
});
