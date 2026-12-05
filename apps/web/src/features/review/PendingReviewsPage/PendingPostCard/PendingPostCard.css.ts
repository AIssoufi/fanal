import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { BELOW_DESKTOP_MEDIA } from '../../../../styles/media';

/**
 * A post to review, as in the Dashboard mockup: bordered, its rows 10 px apart, which takes
 * `space[3]`, inside 14 px, which takes `space[4]`.
 */
export const card = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  height: '100%',
  boxSizing: 'border-box',
  padding: vars.space[4],
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  background: vars.color.surface,
});

/** Initials of the author beside the name of the post. */
export const head = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Name and line of the post, which take the room left. */
export const text = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
});

/** Name of the post, in 14 px semibold. */
export const title = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  margin: 0,
  color: vars.color.ink,
  overflowWrap: 'anywhere',
});

/** « Hugo Martin · prévue le 10 déc. sur 3 comptes », in 12 px. */
export const line = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.inkMuted,
});

/** « Valider » and « Relire », 8 px apart. */
export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
  marginTop: 'auto',
});

/** A button of the card, as wide as its text; on a tablet or a phone, the buttons share the row. */
export const action = style({
  flex: 'none',
  '@media': {
    [BELOW_DESKTOP_MEDIA]: { flex: 1 },
  },
});
