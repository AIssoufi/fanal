import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Heading, proof, then the refusal. */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** « Confirmez que c’est vous », in semibold. */
export const title = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  margin: 0,
  color: vars.color.ink,
});

/** Why an account without a password goes through Google. */
export const text = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
  overflowWrap: 'anywhere',
});

/** « ou », between two lines. */
export const separator = style({
  ...vars.text.caption,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  color: vars.color.inkMuted,
});

/** A line of the separator, as long as the room left. */
export const line = style({
  flex: 1,
  height: BORDER_WIDTH,
  background: vars.color.border,
});

/** « Continuer avec Google », as wide as the dialog. */
export const googleButton = style({
  width: '100%',
});

/** Refusal above the buttons; once scrolled into view, it keeps the room of the dialog under it. */
export const refusal = style({
  scrollMarginBlock: vars.space[5],
});

/** Refusal of « Supprimer définitivement » before any proof, drawn as the error of a field. */
export const inlineRefusal = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.danger,
});
