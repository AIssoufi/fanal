import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style, styleVariants } from '@vanilla-extract/css';

/**
 * Badge above the title, by state of the screen: the danger tint of a failure, the accent tint
 * once all is online (PublishFailed mockup), the sunken surface while the post is sent again.
 */
export const badge = styleVariants(
  {
    failed: { background: vars.color.dangerTint, color: vars.color.danger },
    sendingAgain: { background: vars.color.surfaceSunken, color: vars.color.inkSoft },
    online: { background: vars.color.accentTint, color: vars.color.onAccentTint },
  },
  (colors) => [
    {
      ...vars.text.caption,
      display: 'inline-flex',
      alignItems: 'center',
      paddingInline: vars.space[3],
      paddingBlock: vars.space[1],
      borderRadius: vars.radius.full,
      fontWeight: FONT_WEIGHT.semibold,
    },
    colors,
  ],
);

/** Accounts of the post, one row each, in one outlined list. */
export const targets = style({
  margin: 0,
  padding: 0,
  listStyle: 'none',
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  overflow: 'hidden',
});

/** Row of an account, a line between rows. */
export const target = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  padding: vars.space[4],
  selectors: {
    '& + &': { borderTop: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}` },
  },
});

/**
 * Row of a failed account, on a faint ground. The #FDF6F3 of the mockup takes the closest token,
 * the muted surface.
 */
export const failedTarget = style({
  background: vars.color.surfaceMuted,
});

/** Badge, name and state of an account, on one line. */
export const targetHead = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Name of an account and the line under it, which take the room left. */
export const targetText = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[1],
  minWidth: 0,
});

/** "Facebook · Maison Lumen". */
export const targetName = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.ink,
});

/** "Publiée à 10 h 00", or "5 tentatives, la dernière à 10 h 21". */
export const targetMeta = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});

/** State of an account: "En ligne" in the accent color, "Échec" in the danger color. */
export const state = styleVariants({
  online: { ...vars.text.label, color: vars.color.accentStrong },
  failed: { ...vars.text.label, color: vars.color.danger },
});

/**
 * Answer of the network under a failed account, on the surface. The #F1C9B8 border of the
 * mockup takes the danger tint.
 */
export const answer = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  padding: vars.space[3],
  border: `${BORDER_WIDTH} solid ${vars.color.dangerTint}`,
  borderRadius: vars.radius.md,
  background: vars.color.surface,
});

/** "Réponse de X". */
export const answerLabel = style({
  ...vars.text.label,
  color: vars.color.danger,
});

/** Text of the answer of the network. */
export const answerText = style({
  ...vars.text.body,
  color: vars.color.inkSoft,
});

/** "Fanal a fait 5 tentatives entre 10 h 00 et 10 h 21, …". */
export const summary = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: `${vars.space[4]} 0 0`,
  color: vars.color.inkMuted,
});

/** Failure of an action, on the tint of the danger color. */
export const actionFailure = style({
  ...vars.text.label,
  margin: `${vars.space[4]} 0 0`,
  padding: vars.space[3],
  borderRadius: vars.radius.sm,
  background: vars.color.dangerTint,
  color: vars.color.danger,
});

/** "Retour au tableau de bord", a link drawn as the primary button, without its underline. */
export const link = style({
  textDecoration: 'none',
});
