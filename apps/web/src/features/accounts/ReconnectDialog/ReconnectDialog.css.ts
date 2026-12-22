import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Line height of the notice, 1.55 in the mockup, without a token. */
const NOTICE_LINE_HEIGHT = 1.55;

/** Body of the dialog: the account, then the notice, 16 px apart. */
export const body = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/** Notice and its boxes before the renewal, 14 px apart, which takes 12 px. */
export const pending = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** « La connexion à TikTok est simulée… », 14 px in the soft ink. */
export const notice = style({
  ...vars.text.body,
  margin: 0,
  lineHeight: NOTICE_LINE_HEIGHT,
  color: vars.color.inkSoft,
});

/** « Publications concernées » box, in the danger tint, 10 px of radius, its lines 8 px apart. */
export const affected = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  padding: vars.space[3],
  borderRadius: vars.radius.md,
  background: vars.color.dangerTint,
  color: vars.color.danger,
});

/** « Publications concernées », 13 px semibold. */
export const affectedTitle = style({
  ...vars.text.label,
  margin: 0,
});

/** The posts that the expiry stops, 14 px. */
export const affectedText = style({
  ...vars.text.body,
  margin: 0,
});

/** « Vos publications et vos statistiques sont conservées… », 13 px muted. */
export const kept = style({
  ...vars.text.label,
  margin: 0,
  fontWeight: FONT_WEIGHT.regular,
  color: vars.color.inkMuted,
});

/**
 * « Connexion renouvelée… » box, in the accent tint, its tick 12 px before the text. It takes the
 * focus once the network sent the browser back, without the ring of a control.
 */
export const renewed = style({
  ...vars.text.body,
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.space[3],
  margin: 0,
  padding: vars.space[3],
  borderRadius: vars.radius.md,
  background: vars.color.accentTint,
  color: vars.color.onAccentTint,
  selectors: {
    '&:focus': { outline: 'none' },
  },
});

/** Tick of the renewal, which keeps its size beside a long text. */
export const renewedIcon = style({
  flex: 'none',
  display: 'flex',
});
