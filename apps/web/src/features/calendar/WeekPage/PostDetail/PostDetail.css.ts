import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { DETAIL_MIN_WIDTH_PX } from './constants';

/**
 * Card of the detail, on the right of the week, under it on a narrow screen. The 14 px between
 * its parts take `space[3]`, the nearest token.
 */
export const detail = style({
  flex: `1 1 ${String(DETAIL_MIN_WIDTH_PX)}px`,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  boxSizing: 'border-box',
  padding: vars.space[5],
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.xl,
  background: vars.color.surface,
});

/** The state, then the author. */
export const top = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[2],
});

/** « Par Camille Roux ». */
export const author = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});

/** Title of the post; the 18 px of the mockup take the title size. */
export const title = style({
  ...vars.text.title,
  margin: 0,
  overflowWrap: 'anywhere',
});

/** « Jeudi 3 décembre à 12 h 00 ». */
export const when = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  margin: 0,
  color: vars.color.inkSoft,
});

/** Text of the post, with its line breaks. */
export const text = style({
  ...vars.text.body,
  margin: 0,
  whiteSpace: 'pre-line',
  overflowWrap: 'anywhere',
});

/** Why an approved post does not move, in place of « Déplacer ». */
export const refusal = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  padding: vars.space[3],
  borderRadius: vars.radius.md,
  background: vars.color.surfaceSunken,
  color: vars.color.inkSoft,
});

/** « Modifier », under a rule. */
export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
  paddingTop: vars.space[2],
  borderTop: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
});

/** A week without a post. */
export const empty = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkMuted,
});
