import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Box of the Google account, grey with a thin border, as the decision of #135 describes it. */
export const box = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[3],
  padding: `${vars.space[3]} ${vars.space[4]}`,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.md,
  background: vars.color.surfaceMuted,
  color: vars.color.ink,
});

/**
 * Mark, name and address, which keep one line together: as wide as the address needs, they send
 * « Changer de compte » to the next line when both do not fit, as on a phone, and cut the address
 * only when it is wider than the box by itself.
 */
export const account = style({
  display: 'flex',
  flex: '1 1 auto',
  alignItems: 'center',
  gap: vars.space[3],
  minWidth: 0,
});

/** Name and address, one under the other. */
export const identity = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
});

/** Name given by Google, in `label`. */
export const name = style({
  ...vars.text.label,
  margin: 0,
  overflowWrap: 'anywhere',
});

/** Address of the Google account: `body-sm` in the decision, which no token holds: `caption`. */
export const email = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.inkSoft,
  overflowWrap: 'anywhere',
});

/** « Changer de compte », with a touch target of 44 px. */
export const change = style({
  ...vars.text.label,
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: vars.size.controlLg,
});
