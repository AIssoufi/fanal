import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FOCUS_RING_OFFSET, FOCUS_RING_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Box of the account, then « Identité confirmée », which goes under it when they lack room. */
export const row = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[3],
  padding: `${vars.space[3]} ${vars.space[4]}`,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
  background: vars.color.surfaceMuted,
});

/** Mark of Google and the identity beside it. */
export const account = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  minWidth: 0,
});

/** The mark, which never shrinks. */
export const mark = style({
  flex: 'none',
});

/** Name over address. */
export const identity = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
});

/** Name of the user, in semibold. */
export const name = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.ink,
  overflowWrap: 'anywhere',
});

/** Address of the account; a long one wraps. */
export const email = style({
  ...vars.text.caption,
  color: vars.color.inkSoft,
  overflowWrap: 'anywhere',
});

/**
 * « Identité confirmée »; its ring shows whenever it holds the focus, as the mockup draws it. The
 * margin takes back the room of the ring, so that the words stay on the edge of the box.
 */
export const confirmed = style({
  ...vars.text.label,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  margin: `0 calc(-1 * ${vars.space[2]})`,
  padding: `${BORDER_WIDTH} ${vars.space[2]}`,
  borderRadius: vars.radius.xs,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.accentStrong,
  selectors: {
    '&:focus': {
      outline: `${FOCUS_RING_WIDTH} solid ${vars.color.accent}`,
      outlineOffset: FOCUS_RING_OFFSET,
    },
  },
});

/** Tick before the words, 18 px. */
export const check = style({
  flex: 'none',
  width: vars.size.badgeXs,
  height: vars.size.badgeXs,
});
