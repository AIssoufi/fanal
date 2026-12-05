import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** The column of the menu: its 20 px by 16 px of room take `space[5]` and `space[4]`. */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  padding: `${vars.space[5]} ${vars.space[4]}`,
});

/** The list of the sections, on the surface, with the 14 px corners of the mockup (`radius.xl`). */
export const sections = style({
  display: 'flex',
  flexDirection: 'column',
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.xl,
  background: vars.color.surface,
  overflow: 'hidden',
});

/**
 * « Se déconnecter », the secondary button of the kit across the column, in the danger color, 15 px
 * with the 14 px corners of the mockup (`radius.xl`). Its 52 px take the height of the buttons,
 * 44 px, and its outline #E3A58C, which no token holds, `dangerStrong`, as on the profile page.
 */
export const logOut = style({
  ...vars.text.bodyLg,
  fontWeight: FONT_WEIGHT.semibold,
  width: '100%',
  borderColor: vars.color.dangerStrong,
  borderRadius: vars.radius.xl,
  color: vars.color.danger,
});

/**
 * « Créer mon compte » of the demo, the secondary button of the kit across the column, 15 px, as
 * « Quitter la démo » under it. Its 52 px take the height of the buttons, 44 px.
 */
export const createAccount = style({
  ...vars.text.bodyLg,
  fontWeight: FONT_WEIGHT.semibold,
  width: '100%',
  textDecoration: 'none',
});

/** « Fanal 0.1.0 · Démo technique », 12 px in the muted ink, centered. */
export const version = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.inkMuted,
  textAlign: 'center',
});
