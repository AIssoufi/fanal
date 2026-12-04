import { vars } from '@fanal/tokens';
import { BORDER_WIDTH_STRONG, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { CONTENT_BASIS, EXCERPT_LINES, PLANNED_MIN_WIDTH } from './constants';

/**
 * Card of a draft, on the dashed border of the drafts; its 18 px by 20 px of room take
 * `space[4]` and `space[5]`. Its parts wrap under one another on a narrow screen.
 */
export const card = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `${vars.space[4]} ${vars.space[6]}`,
  padding: `${vars.space[4]} ${vars.space[5]}`,
  border: `${BORDER_WIDTH_STRONG} dashed ${vars.color.draftBorder}`,
  borderRadius: vars.radius.xl,
  background: vars.color.surface,
});

/** Title, text and details of the draft, which take the room left. */
export const content = style({
  flex: `1 1 ${CONTENT_BASIS}`,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});

/** Title and size of the thread, on one row. */
export const heading = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[2],
});

/** Title of the draft. */
export const title = style({
  ...vars.text.title,
  margin: 0,
  color: vars.color.ink,
});

/** "Fil de 3 messages", in a muted pill. */
export const badge = style({
  ...vars.text.caption,
  fontWeight: FONT_WEIGHT.semibold,
  display: 'inline-flex',
  alignItems: 'center',
  padding: `${vars.space[1]} ${vars.space[2]}`,
  borderRadius: vars.radius.full,
  background: vars.color.surfaceSunken,
  color: vars.color.inkSoft,
});

/**
 * Text of the draft, cut after two lines, as in the Drafts mockup. The mockup cuts it with
 * `-webkit-line-clamp`, which needs the deprecated `-webkit-box-orient`: the height of two lines
 * cuts it here, without an ellipsis.
 */
export const excerpt = style({
  ...vars.text.body,
  margin: 0,
  maxHeight: `calc(${EXCERPT_LINES} * ${vars.text.body.lineHeight})`,
  overflow: 'hidden',
  color: vars.color.inkSoft,
});

/** Networks, their names, and when the draft changed and by whom. */
export const meta = style({
  ...vars.text.caption,
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `${vars.space[2]} ${vars.space[3]}`,
  color: vars.color.inkMuted,
});

/** Badges of the networks, close together. */
export const badges = style({
  display: 'flex',
  gap: vars.space[1],
});

/** "Date prévue" and the date, in a column. */
export const planned = style({
  flex: '0 1 auto',
  minWidth: PLANNED_MIN_WIDTH,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: vars.space[1],
});

/** "Date prévue". */
export const plannedLabel = style({
  ...vars.text.caption,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.inkMuted,
});

/** Planned date, or "Sans date". */
export const plannedDate = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.ink,
});

/** "Reprendre" and "Supprimer". */
export const actions = style({
  flex: '0 0 auto',
  display: 'flex',
  gap: vars.space[2],
});
