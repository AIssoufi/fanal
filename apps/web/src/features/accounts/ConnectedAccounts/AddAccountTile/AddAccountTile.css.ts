import { vars } from '@fanal/tokens';
import {
  BORDER_WIDTH_STRONG,
  FOCUS_RING_OFFSET,
  FOCUS_RING_WIDTH,
  FONT_WEIGHT,
} from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Height of the tile, as tall as a card of an account in the mockup. */
const TILE_MIN_HEIGHT = '220px';

/**
 * Dashed tile « Ajouter un compte », 14 px of radius, its texts centered 8 px apart. The mockup
 * draws its outline in a grey without a token: the outline of the drafts takes it.
 */
export const tile = style({
  ...vars.text.body,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.space[2],
  width: '100%',
  minHeight: TILE_MIN_HEIGHT,
  padding: vars.space[5],
  borderRadius: vars.radius.xl,
  border: `${BORDER_WIDTH_STRONG} dashed ${vars.color.draftBorder}`,
  background: 'transparent',
  color: vars.color.inkSoft,
  fontWeight: FONT_WEIGHT.semibold,
  cursor: 'pointer',
  selectors: {
    '&:hover': { borderColor: vars.color.accent, color: vars.color.ink },
    '&:focus-visible': {
      outline: `${FOCUS_RING_WIDTH} solid ${vars.color.accent}`,
      outlineOffset: FOCUS_RING_OFFSET,
    },
  },
});

/** The plus, 22 px as in the mockup, which takes the closest icon size of the controls. */
export const icon = style({
  width: vars.space[6],
  height: vars.space[6],
});

/** « Facebook, LinkedIn, YouTube, TikTok ou X », 12 px muted. */
export const networks = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});
