import { vars } from '@fanal/tokens';
import { FONT_WEIGHT, MOVE_OUTLINE_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { COMPACT_CARD_WIDTH_PX } from '../../constants/drag';

/** The compact card, from the event-states board: 12 px by 16 px of room. */
export const card = style({
  display: 'flex',
  flexDirection: 'column',
  boxSizing: 'border-box',
  width: `${String(COMPACT_CARD_WIDTH_PX)}px`,
  padding: `${vars.space[3]} ${vars.space[4]}`,
  border: `${MOVE_OUTLINE_WIDTH} solid ${vars.color.accent}`,
  borderRadius: vars.radius.lg,
  background: vars.color.accentTint,
  boxShadow: vars.shadow.dialog,
  color: vars.color.ink,
});

/** The card over a place that refuses the post. */
export const refusedCard = style({
  borderColor: vars.color.dangerStrong,
  background: vars.color.dangerTint,
});

/** Title of the post, on one line, 15 px in semibold. */
export const title = style({
  ...vars.text.bodyLg,
  overflow: 'hidden',
  fontWeight: FONT_WEIGHT.semibold,
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

/** « Samedi 5 décembre à 12 h 00 », 13 px in semibold. */
export const line = style({
  ...vars.text.caption,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[1],
  color: vars.color.onAccentTint,
  fontWeight: FONT_WEIGHT.semibold,
  selectors: {
    [`${refusedCard} > &`]: { color: vars.color.danger },
  },
});

/** Icon of a refusal, 16 px. */
export const icon = style({
  flex: 'none',
  width: vars.space[4],
  height: vars.space[4],
});
