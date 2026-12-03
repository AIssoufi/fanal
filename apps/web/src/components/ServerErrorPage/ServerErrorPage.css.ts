import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { CONTENT_MAX_WIDTH } from './constants';

/** Column of the page, from the ServerError mockup. */
export const content = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
  width: '100%',
  maxWidth: CONTENT_MAX_WIDTH,
});

/** "Service indisponible" pill, in the danger tint; the 28 px of the mockup come from padding. */
export const pill = style({
  ...vars.text.label,
  alignSelf: 'flex-start',
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[2],
  paddingBlock: vars.space[1],
  paddingInline: vars.space[3],
  borderRadius: vars.radius.full,
  background: vars.color.dangerTint,
  color: vars.color.danger,
});

/** Dot of the pill, in the strong danger color. */
export const pillDot = style({
  flex: 'none',
  width: vars.space[2],
  height: vars.space[2],
  borderRadius: vars.radius.full,
  background: vars.color.dangerStrong,
});

/** Title of the page. */
export const title = style({
  ...vars.text.displayXl,
  margin: 0,
});

/** Explanation under the title; the 16 px of the mockup take `body-lg`. */
export const description = style({
  ...vars.text.bodyLg,
  margin: 0,
  color: vars.color.inkSoft,
});

/** Card of what stays safe. */
export const safeNotes = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  margin: 0,
  padding: vars.space[4],
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  background: vars.color.surface,
  listStyle: 'none',
});

/** One thing that stays safe, after its check mark. */
export const safeNote = style({
  ...vars.text.body,
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.space[3],
});

/** Check mark of a safe note, 16 px in the accent color, lowered onto the first line. */
export const safeNoteIcon = style({
  flex: 'none',
  width: vars.space[4],
  height: vars.space[4],
  marginTop: vars.space[1],
  color: vars.color.accent,
});

/** Status of the tries, one line high even when empty, so the button does not move. */
export const retryStatus = style({
  ...vars.text.body,
  minHeight: vars.text.body.lineHeight,
  color: vars.color.inkSoft,
});

/** Reference of the error for the support. */
export const supportReference = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.inkMuted,
});
