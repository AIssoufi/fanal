import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/**
 * Box of the disconnection, 16 px inside, its lines 12 px apart, on the danger tint and outlined
 * in `danger-border` (decisions of 6 December 2026).
 */
export const zone = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  padding: vars.space[4],
  border: `${BORDER_WIDTH} solid ${vars.color.dangerBorder}`,
  borderRadius: vars.radius.lg,
  background: vars.color.dangerTint,
});

/** « Déconnecter ce compte », 14 px semibold in the danger color. */
export const title = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  margin: 0,
  color: vars.color.danger,
});

/** Warning beside « Déconnecter », which goes under it on a narrow screen. */
export const offer = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[3],
});

/** « Fanal ne pourra plus publier sur cette page. », 13 px regular in the muted ink. */
export const warning = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  color: vars.color.inkMuted,
});

/** What the disconnection changes, in the soft ink. */
export const consequence = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
});

/** « Oui, déconnecter » beside « Garder le compte », 8 px apart. */
export const choices = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
});
