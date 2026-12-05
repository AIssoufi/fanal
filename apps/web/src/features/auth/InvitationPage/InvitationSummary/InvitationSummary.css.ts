import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Box of the summary on the ground color, its parts 12 px apart and 16 px inside. */
export const summary = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  padding: vars.space[4],
  borderRadius: vars.radius.lg,
  background: vars.color.ground,
});

/** Square of the workspace beside its name and who invites, 12 px apart. */
export const workspace = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Name of the workspace above who invites, the 2 px of the mockup on `space[1]`. */
export const names = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  minWidth: 0,
});

/** Name of the workspace, 15 px in semibold. */
export const workspaceName = style({
  ...vars.text.bodyLg,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.ink,
});

/** « Invitation de Camille Roux », 13 px in the muted ink. */
export const inviter = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  color: vars.color.inkMuted,
});

/** Role and what it allows, 13 px, 4 px apart. */
export const role = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
});

/** « Rôle : » beside the name of the role, the 6 px of the mockup on `space[2]`. */
export const roleLine = style({
  display: 'flex',
  gap: vars.space[2],
  margin: 0,
});

/** « Rôle : », in the muted ink. */
export const roleTerm = style({
  color: vars.color.inkMuted,
});

/** Name of the role, in semibold. */
export const roleName = style({
  margin: 0,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.ink,
});

/** What the role allows, in the soft ink. */
export const roleSummary = style({
  margin: 0,
  color: vars.color.inkSoft,
});
